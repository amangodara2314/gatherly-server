import { Types } from "mongoose";
import Event from "../../models/event.model.js";
import { escapeRegex } from "../../utils/queryHelpers.js";

const TICKET_FIELDS =
  "status registeredCount maxRegistrations registrationStart registrationEnd ticketCategories";

const toObjectId = (id) => new Types.ObjectId(String(id));

const editable = (eventId, orgId) => ({
  _id: eventId,
  orgId,
  status: { $ne: "cancelled" },
});

function findOwnedEvent(eventId, orgId) {
  return Event.findOne({ _id: eventId, orgId }).select(TICKET_FIELDS).lean();
}

function pushTicketCategory(eventId, orgId, category, maxCategories) {
  return Event.findOneAndUpdate(
    {
      ...editable(eventId, orgId),
      [`ticketCategories.${maxCategories - 1}`]: { $exists: false },
      ticketCategories: {
        $not: {
          $elemMatch: {
            name: { $regex: `^${escapeRegex(category.name)}$`, $options: "i" },
          },
        },
      },
    },
    { $push: { ticketCategories: category } },
    { new: true },
  )
    .select(TICKET_FIELDS)
    .lean();
}

function updateTicketCategory(eventId, orgId, categoryId, changes) {
  const target = { _id: toObjectId(categoryId) };
  if (changes.quantity != null) target.registered = { $lte: changes.quantity };

  const $set = {};
  for (const [field, value] of Object.entries(changes)) {
    $set[`ticketCategories.$.${field}`] = value;
  }

  return Event.findOneAndUpdate(
    { ...editable(eventId, orgId), ticketCategories: { $elemMatch: target } },
    { $set },
    { new: true },
  )
    .select(TICKET_FIELDS)
    .lean();
}

function deleteTicketCategory(eventId, orgId, categoryId) {
  const id = toObjectId(categoryId);

  return Event.findOneAndUpdate(
    {
      ...editable(eventId, orgId),
      ticketCategories: { $elemMatch: { _id: id, registered: 0 } },
    },
    { $pull: { ticketCategories: { _id: id, registered: 0 } } },
    { new: true },
  )
    .select(TICKET_FIELDS)
    .lean();
}

function updateRegistrationSettings(eventId, orgId, changes) {
  const filter = editable(eventId, orgId);
  if (typeof changes.maxRegistrations === "number") {
    filter.registeredCount = { $lte: changes.maxRegistrations };
  }

  return Event.findOneAndUpdate(filter, { $set: changes }, { new: true })
    .select(TICKET_FIELDS)
    .lean();
}

export default {
  findOwnedEvent,
  pushTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  updateRegistrationSettings,
};
