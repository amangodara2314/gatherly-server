import Event from "../../models/event.model.js";

const LIST_PROJECTION = "-landingPage -formFields -__v";

async function createEvent(data) {
  return Event.create(data);
}

async function slugExists(slug) {
  return Boolean(await Event.exists({ slug }));
}

async function findOwnedEvent(eventId, orgId) {
  return Event.findOne({ _id: eventId, orgId }).select("-__v").lean();
}

async function updateOwnedEvent(eventId, orgId, changes) {
  return Event.findOneAndUpdate(
    { _id: eventId, orgId, status: { $ne: "cancelled" } },
    { $set: changes },
    { new: true, runValidators: true },
  )
    .select("-__v")
    .lean();
}

async function listOwnedEvents({ filter, sort, skip, limit }) {
  const [items, total] = await Promise.all([
    Event.find(filter)
      .select(LIST_PROJECTION)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
  ]);
  return { items, total };
}

export default {
  createEvent,
  slugExists,
  findOwnedEvent,
  updateOwnedEvent,
  listOwnedEvents,
};
