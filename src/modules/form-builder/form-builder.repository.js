import Event from "../../models/event.model.js";

function findOwnedEvent(eventId, orgId) {
  return Event.findOne({ _id: eventId, orgId })
    .select("status registeredCount formFields")
    .lean();
}

function replaceFormFields(
  eventId,
  orgId,
  formFields,
  { requireNoRegistrations = false } = {},
) {
  const filter = { _id: eventId, orgId, status: { $ne: "cancelled" } };
  if (requireNoRegistrations) filter.registeredCount = 0;

  return Event.findOneAndUpdate(
    filter,
    { $set: { formFields } },
    { new: true, runValidators: true },
  )
    .select("formFields")
    .lean();
}

export default { findOwnedEvent, replaceFormFields };
