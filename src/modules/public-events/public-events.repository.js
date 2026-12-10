import Event from "../../models/event.model.js";
import "../../models/organization.model.js";

const PUBLIC_FIELDS = [
  "slug name description category date startTime endTime mode venue",
  "organizer contact bannerUrl logoUrl galleryUrls promoVideoUrl",
  "status registrationStart registrationEnd maxRegistrations registeredCount",
  "ticketCategories formFields landingPage orgId takedown",
].join(" ");

function findPublicEventBySlug(slug) {
  return Event.findOne({
    slug,
    status: { $in: ["published", "closed"] },
    "takedown.isTakenDown": { $ne: true },
  })
    .select(PUBLIC_FIELDS)
    .populate({ path: "orgId", select: "name logoUrl" })
    .lean();
}

export default { findPublicEventBySlug };
