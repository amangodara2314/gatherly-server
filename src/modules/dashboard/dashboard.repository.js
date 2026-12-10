import { Types } from "mongoose";
import Event from "../../models/event.model.js";
import Registration from "../../models/registration.model.js";

const EVENT_CARD_FIELDS = "-landingPage -formFields -ticketCategories -__v";

const toObjectId = (id) => new Types.ObjectId(String(id));

export function buildEventStatsPipeline(orgId, today) {
  const isLive = { $in: ["$status", ["published", "closed"]] };
  const notCancelled = { $ne: ["$status", "cancelled"] };
  const notOverYet = { $gte: ["$date", today] };
  const alreadyOver = { $lt: ["$date", today] };
  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });

  return [
    { $match: { orgId: toObjectId(orgId) } },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        draftEvents: count({ $eq: ["$status", "draft"] }),
        activeEvents: count({ $and: [isLive, notOverYet] }),
        upcomingEvents: count({ $and: [notCancelled, notOverYet] }),
        pastEvents: count({ $and: [notCancelled, alreadyOver] }),
      },
    },
    { $project: { _id: 0 } },
  ];
}

async function getEventStats(orgId, today) {
  const [stats] = await Event.aggregate(buildEventStatsPipeline(orgId, today));

  return (
    stats ?? {
      totalEvents: 0,
      draftEvents: 0,
      activeEvents: 0,
      upcomingEvents: 0,
      pastEvents: 0,
    }
  );
}

function countRegistrations(orgId) {
  return Registration.countDocuments({ orgId });
}

function findUpcomingEvents(orgId, today, limit) {
  return Event.find({
    orgId,
    status: { $ne: "cancelled" },
    date: { $gte: today },
  })
    .sort({ date: 1, startTime: 1, _id: 1 })
    .limit(limit)
    .select(EVENT_CARD_FIELDS)
    .lean();
}

function findPastEvents(orgId, today, limit) {
  return Event.find({
    orgId,
    status: { $ne: "cancelled" },
    date: { $lt: today },
  })
    .sort({ date: -1, startTime: -1, _id: -1 })
    .limit(limit)
    .select(EVENT_CARD_FIELDS)
    .lean();
}

function findRecentRegistrations(orgId, limit) {
  return Registration.find({ orgId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .select("registrationId name email ticketCategoryName eventId createdAt")
    .populate({ path: "eventId", select: "name slug" })
    .lean();
}

export default {
  getEventStats,
  countRegistrations,
  findUpcomingEvents,
  findPastEvents,
  findRecentRegistrations,
};
