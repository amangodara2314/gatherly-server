import { AppError } from "../../errors/app.error.js";
import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import {
  getRegistrationState,
  getSeatsRemaining,
} from "../../utils/registrationState.js";
import { generateRegistrationId } from "../../utils/registrationId.js";
import { isDuplicateKeyError } from "../../utils/mongoErrors.js";
import registrationRepository, {
  SeatUnavailableError,
} from "./registration.repository.js";
import { validateAnswers, pickContact } from "./registration.answers.js";
import { sendConfirmationEmail } from "./registration.email.js";

const MAX_ATTEMPTS = 5;

const CLOSED_MESSAGES = {
  closed: "Registrations for this event are closed",
  not_started: "Registration for this event hasn't opened yet",
  ended: "Registration for this event has ended",
  sold_out: "Sorry, this event is sold out",
};

const DUPLICATE_MESSAGE = "This email is already registered for this event";

const validationError = (details) =>
  new ValidationError("Validation failed", { details });

const eventSummary = (event) => ({
  name: event.name,
  slug: event.slug,
  date: event.date,
  startTime: event.startTime,
  endTime: event.endTime,
  mode: event.mode,
  venue: event.mode === "offline" ? event.venue : undefined,
});

async function register(slug, input) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const event = await registrationRepository.findEventForRegistration(slug);
    if (!event) throw new NotFoundError("Event not found");

    const state = getRegistrationState(event);
    if (!state.open) {
      if (state.reason === "unavailable")
        throw new NotFoundError("Event not found");
      throw new ConflictError(CLOSED_MESSAGES[state.reason]);
    }

    const category = event.ticketCategories.find(
      (item) => String(item._id) === input.ticketCategoryId,
    );
    if (!category) {
      throw validationError([
        {
          path: "body.ticketCategoryId",
          message: "Choose a valid ticket category",
        },
      ]);
    }

    const seats = getSeatsRemaining(event).perCategory.find(
      (item) => String(item.id) === String(category._id),
    );
    if (!seats || seats.remaining <= 0) {
      throw new ConflictError(
        `The "${category.name}" tickets are sold out. Choose another category`,
      );
    }

    const { answers, issues } = validateAnswers(
      event.formFields,
      input.answers,
    );
    if (issues.length > 0) {
      throw validationError(
        issues.map((issue) => ({ ...issue, path: `body.${issue.path}` })),
      );
    }

    const { name, email, phone } = pickContact(event.formFields, answers);
    if (!name || !email) {
      throw new AppError(
        "This event's registration form is misconfigured",
        500,
      );
    }

    if (await registrationRepository.isEmailRegistered(event._id, email)) {
      throw new ConflictError(DUPLICATE_MESSAGE);
    }

    try {
      const registration = await registrationRepository.takeSeatAndCreate({
        event,
        category,
        registration: {
          registrationId: generateRegistrationId(),
          eventId: event._id,
          orgId: event.orgId,
          ticketCategoryId: category._id,
          ticketCategoryName: category.name,
          name,
          email,
          phone,
          answers,
        },
      });

      sendConfirmationEmail(registration, event);

      return {
        registration: {
          registrationId: registration.registrationId,
          name: registration.name,
          email: registration.email,
          ticketCategory: registration.ticketCategoryName,
          registeredAt: registration.createdAt,
        },
        event: eventSummary(event),
      };
    } catch (error) {
      if (error instanceof SeatUnavailableError) continue;
      if (isDuplicateKeyError(error, "registrationId")) continue;

      if (isDuplicateKeyError(error, "email"))
        throw new ConflictError(DUPLICATE_MESSAGE);
      throw error;
    }
  }

  throw new ConflictError(
    "Many people are registering right now. Please try again",
  );
}

async function getConfirmation(registrationId) {
  const registration =
    await registrationRepository.findForConfirmation(registrationId);
  if (!registration?.eventId) throw new NotFoundError("Registration not found");

  const event = registration.eventId;
  return {
    registration: {
      registrationId: registration.registrationId,
      name: registration.name,
      ticketCategory: registration.ticketCategoryName,
      registeredAt: registration.createdAt,
    },
    event: { ...eventSummary(event), status: event.status },
  };
}

async function listEventRegistrations(orgId, eventId, query) {
  const eventExists = await registrationRepository.findOwnedEvent(
    eventId,
    orgId,
  );
  if (!eventExists) throw new NotFoundError("Event");

  const { items, total } = await registrationRepository.listEventRegistrations({
    eventId,
    orgId,
    ...query,
    skip: (query.page - 1) * query.limit,
    limit: query.limit,
  });

  return {
    items: items.map((item) => ({
      registrationId: item.registrationId,
      name: item.name,
      email: item.email,
      phone: item.phone ?? null,
      ticketCategoryId: item.ticketCategoryId,
      ticketCategory: item.ticketCategoryName,
      answers: item.answers ?? {},
      emailStatus: item.emailStatus,
      registeredAt: item.createdAt,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export default { register, getConfirmation, listEventRegistrations };
