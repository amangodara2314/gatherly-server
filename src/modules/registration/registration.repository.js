import mongoose from "mongoose";
import Event from "../../models/event.model.js";
import Registration from "../../models/registration.model.js";
import { escapeRegex } from "../../utils/queryHelpers.js";

export class SeatUnavailableError extends Error {
  constructor() {
    super("No seat available");
    this.name = "SeatUnavailableError";
  }
}

const REGISTRATION_EVENT_FIELDS = [
  "orgId slug name date startTime endTime mode venue meetingLink organizer contact",
  "status takedown registrationStart registrationEnd maxRegistrations registeredCount",
  "ticketCategories formFields landingPage.theme",
].join(" ");

function findEventForRegistration(slug) {
  return Event.findOne({
    slug,
    status: { $in: ["published", "closed"] },
    "takedown.isTakenDown": { $ne: true },
  })
    .select(REGISTRATION_EVENT_FIELDS)
    .lean();
}

function findOwnedEvent(eventId, orgId) {
  return Event.exists({ _id: eventId, orgId });
}

async function listEventRegistrations({
  eventId,
  orgId,
  q,
  ticketCategoryId,
  from,
  to,
  skip,
  limit,
}) {
  const filter = { eventId, orgId };

  if (q) {
    const search = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [
      { registrationId: search },
      { name: search },
      { email: search },
      { phone: search },
    ];
  }
  if (ticketCategoryId) filter.ticketCategoryId = ticketCategoryId;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
    if (to) {
      const endExclusive = new Date(`${to}T00:00:00.000Z`);
      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
      filter.createdAt.$lt = endExclusive;
    }
  }

  const [items, total] = await Promise.all([
    Registration.find(filter)
      .select(
        "registrationId name email phone ticketCategoryId ticketCategoryName answers emailStatus createdAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Registration.countDocuments(filter),
  ]);

  return { items, total };
}

async function isEmailRegistered(eventId, email) {
  return Boolean(await Registration.exists({ eventId, email }));
}

function takeSeatAndCreate({ event, category, registration }) {
  const cap = event.maxRegistrations ?? null;

  const seatFilter = {
    _id: event._id,
    status: "published",
    "takedown.isTakenDown": { $ne: true },
    maxRegistrations: cap,
    ticketCategories: {
      $elemMatch: {
        _id: category._id,
        quantity: category.quantity,
        registered: { $lt: category.quantity },
      },
    },
  };
  if (cap !== null) seatFilter.registeredCount = { $lt: cap };

  return mongoose.connection.transaction(async (session) => {
    const result = await Event.updateOne(
      seatFilter,
      { $inc: { registeredCount: 1, "ticketCategories.$.registered": 1 } },
      { session },
    );
    if (result.modifiedCount !== 1) throw new SeatUnavailableError();

    const [created] = await Registration.create([registration], { session });
    return created.toObject();
  });
}

function setEmailStatus(registrationDocId, emailStatus) {
  return Registration.updateOne({ _id: registrationDocId }, { emailStatus });
}

function findForConfirmation(registrationId) {
  return Registration.findOne({ registrationId })
    .select("registrationId name ticketCategoryName createdAt eventId")
    .populate({
      path: "eventId",
      select: "name slug date startTime endTime mode venue status",
    })
    .lean();
}

export default {
  findEventForRegistration,
  findOwnedEvent,
  listEventRegistrations,
  isEmailRegistered,
  takeSeatAndCreate,
  setEmailStatus,
  findForConfirmation,
};
