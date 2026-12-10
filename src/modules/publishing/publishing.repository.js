import Event from "../../models/event.model.js";

function findOwnedEvent(eventId, orgId) {
  return Event.findOne({ _id: eventId, orgId })
    .select(
      "slug status takedown registrationStart registrationEnd ticketCategories landingPage.sections",
    )
    .lean();
}

// The status only changes if the event is STILL in one of the states we read it
// in, still owned by this organization and not taken down. When the event is
// going live it must also still have a ticket category, so a last-moment delete
// can't slip an empty event online.
function transitionStatus(eventId, orgId, { from, to, requireCategories }) {
  const filter = {
    _id: eventId,
    orgId,
    status: { $in: from },
    "takedown.isTakenDown": { $ne: true },
  };
  if (requireCategories) filter["ticketCategories.0"] = { $exists: true };

  return Event.findOneAndUpdate(filter, { $set: { status: to } }, { new: true })
    .select("slug status")
    .lean();
}

export default { findOwnedEvent, transitionStatus };
