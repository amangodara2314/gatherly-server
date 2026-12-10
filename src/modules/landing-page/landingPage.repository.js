import Event from "../../models/event.model.js";

const NOT_CANCELLED = { $ne: "cancelled" };
const SELECT = "slug status landingPage bannerUrl logoUrl galleryUrls";

async function findOwnedEvent(eventId, orgId) {
  return Event.findOne({ _id: eventId, orgId }).select(SELECT).lean();
}

async function isEditableEvent(eventId, orgId) {
  return Boolean(
    await Event.exists({ _id: eventId, orgId, status: NOT_CANCELLED }),
  );
}

async function updateLandingPage(eventId, orgId, changes) {
  return Event.findOneAndUpdate(
    { _id: eventId, orgId, status: NOT_CANCELLED },
    { $set: changes },
    { new: true, runValidators: true },
  )
    .select(SELECT)
    .lean();
}

async function updateSection(eventId, orgId, sectionId, section) {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      orgId,
      status: NOT_CANCELLED,
      "landingPage.sections.id": sectionId,
    },
    {
      $set: {
        "landingPage.sections.$.enabled": section.enabled,
        "landingPage.sections.$.data": section.data,
      },
    },
    { new: true, runValidators: true },
  )
    .select(SELECT)
    .lean();
}

export default {
  findOwnedEvent,
  isEditableEvent,
  updateLandingPage,
  updateSection,
};
