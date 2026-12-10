import { NotFoundError } from "../../errors/not-found.error.js";
import {
  getRegistrationState,
  getSeatsRemaining,
} from "../../utils/registrationState.js";
import publicEventsRepository from "./public-events.repository.js";

const toPublicFormField = (field) => ({
  key: field.key,
  label: field.label,
  type: field.type,
  isRequired: field.isRequired,
  placeholder: field.placeholder,
  options: field.options,
  min: field.min,
  max: field.max,
});

async function getPublicEvent(slug) {
  const event = await publicEventsRepository.findPublicEventBySlug(slug);
  if (!event) throw new NotFoundError("Event not found");

  const state = getRegistrationState(event);
  const seats = getSeatsRemaining(event);
  const remainingById = new Map(
    seats.perCategory.map((item) => [String(item.id), item.remaining]),
  );

  return {
    event: {
      slug: event.slug,
      name: event.name,
      description: event.description,
      category: event.category,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,

      venue: event.mode === "offline" ? event.venue : undefined,
      organizer: event.organizer,
      contact: event.contact,
      organization: event.orgId
        ? { name: event.orgId.name, logoUrl: event.orgId.logoUrl }
        : null,
      bannerUrl: event.bannerUrl,
      logoUrl: event.logoUrl,
      galleryUrls: event.galleryUrls,
      promoVideoUrl: event.promoVideoUrl,
      status: event.status,
      landingPage: {
        template: event.landingPage?.template,
        theme: event.landingPage?.theme,

        sections: (event.landingPage?.sections ?? []).filter(
          (section) => section.enabled !== false,
        ),
      },
      formFields: (event.formFields ?? []).map(toPublicFormField),
      ticketCategories: (event.ticketCategories ?? []).map((category) => {
        const remaining = remainingById.get(String(category._id)) ?? 0;
        return {
          _id: category._id,
          name: category.name,
          description: category.description ?? "",
          remaining,
          soldOut: remaining <= 0,
        };
      }),
      registration: {
        open: state.open,
        reason: state.reason,
        opensAt: event.registrationStart ?? null,
        closesAt: event.registrationEnd ?? null,
        seatsRemaining: seats.total,
      },
    },
  };
}

export default { getPublicEvent };
