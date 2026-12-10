import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import ticketsRepository from "./ticket.repository.js";
import { MAX_TICKET_CATEGORIES } from "./ticket.validation.js";

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const timeOf = (date) => (date ? new Date(date).getTime() : null);

const removeUndefined = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined),
  );

const toTicketCategory = (category) => ({
  _id: category._id,
  name: category.name,
  description: category.description ?? "",
  quantity: category.quantity,
  registered: category.registered,
  remaining: Math.max(category.quantity - category.registered, 0),
});

const toSettings = (event) => ({
  registrationStart: event.registrationStart ?? null,
  registrationEnd: event.registrationEnd ?? null,
  maxRegistrations: event.maxRegistrations ?? null,
  registeredCount: event.registeredCount,
});

async function loadEditableEvent(orgId, eventId) {
  const event = await ticketsRepository.findOwnedEvent(eventId, orgId);
  if (!event) throw new NotFoundError("Event not found");
  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }
  return event;
}

function findCategory(event, categoryId) {
  const category = event.ticketCategories.find(
    (item) => String(item._id) === String(categoryId),
  );
  if (!category) throw new NotFoundError("Ticket category not found");
  return category;
}

async function createTicketCategory(orgId, eventId, input) {
  const event = await loadEditableEvent(orgId, eventId);

  if (!event.maxRegistrations) {
    throw new ConflictError(
      "Please provide max registrations of this event before creating a ticket category. Use Registration settings tab",
    );
  }

  if (input.quantity > event.maxRegistrations) {
    throw new ConflictError(
      "Total quantity cannot be more than event max registrations.",
    );
  }

  if (event.ticketCategories.length >= MAX_TICKET_CATEGORIES) {
    throw new ConflictError(
      `An event can have at most ${MAX_TICKET_CATEGORIES} ticket categories`,
    );
  }
  if (event.ticketCategories.some((item) => sameName(item.name, input.name))) {
    throw new ConflictError("A ticket category with this name already exists");
  }

  const updated = await ticketsRepository.pushTicketCategory(
    eventId,
    orgId,
    {
      name: input.name,
      description: input.description,
      quantity: input.quantity,
      registered: 0,
    },
    MAX_TICKET_CATEGORIES,
  );
  if (!updated) {
    throw new ConflictError("The event changed while saving. Please try again");
  }

  const created = updated.ticketCategories.find((item) =>
    sameName(item.name, input.name),
  );
  return {
    ticketCategory: toTicketCategory(created),
    ticketCategories: updated.ticketCategories.map(toTicketCategory),
  };
}

async function updateTicketCategory(orgId, eventId, categoryId, patch) {
  const event = await loadEditableEvent(orgId, eventId);
  const current = findCategory(event, categoryId);
  const changes = removeUndefined(patch);

  if (changes.quantity > event.maxRegistrations) {
    throw new ConflictError(
      "Total quantity cannot be more than event max registrations.",
    );
  }

  if (
    changes.name &&
    event.ticketCategories.some(
      (item) =>
        String(item._id) !== String(categoryId) &&
        sameName(item.name, changes.name),
    )
  ) {
    throw new ConflictError("A ticket category with this name already exists");
  }

  if (changes.quantity != null && changes.quantity < current.registered) {
    throw new ConflictError(
      `${current.registered} seats are already taken, so the quantity can't be lower than that`,
    );
  }

  const updated = await ticketsRepository.updateTicketCategory(
    eventId,
    orgId,
    categoryId,
    changes,
  );
  if (!updated) {
    throw new ConflictError(
      "Seats were taken while you were editing. Reload and try again",
    );
  }

  return {
    ticketCategory: toTicketCategory(findCategory(updated, categoryId)),
    ticketCategories: updated.ticketCategories.map(toTicketCategory),
  };
}

async function deleteTicketCategory(orgId, eventId, categoryId) {
  const event = await loadEditableEvent(orgId, eventId);
  const current = findCategory(event, categoryId);

  if (current.registered > 0) {
    throw new ConflictError(
      "People have already registered in this category, so it can't be deleted",
    );
  }
  if (
    event.ticketCategories.length === 1 &&
    ["published", "closed"].includes(event.status)
  ) {
    throw new ConflictError(
      "A published event needs at least one ticket category. Unpublish the event first",
    );
  }

  const updated = await ticketsRepository.deleteTicketCategory(
    eventId,
    orgId,
    categoryId,
  );
  if (!updated) {
    throw new ConflictError(
      "Someone just registered in this category, so it can't be deleted",
    );
  }

  return { ticketCategories: updated.ticketCategories.map(toTicketCategory) };
}

async function updateRegistrationSettings(orgId, eventId, patch) {
  const event = await loadEditableEvent(orgId, eventId);
  const changes = removeUndefined(patch);

  const merged = { ...event, ...changes };
  const start = timeOf(merged.registrationStart);
  const end = timeOf(merged.registrationEnd);

  if (start && end && end <= start) {
    throw new ValidationError("Registration must end after it starts");
  }
  if (
    merged.maxRegistrations != null &&
    merged.maxRegistrations < event.registeredCount
  ) {
    throw new ConflictError(
      `${event.registeredCount} people have already registered, so the limit can't be lower than that`,
    );
  }

  const updated = await ticketsRepository.updateRegistrationSettings(
    eventId,
    orgId,
    changes,
  );
  if (!updated) {
    throw new ConflictError(
      "More people registered while you were editing. Reload and try again",
    );
  }

  return { settings: toSettings(updated) };
}

export default {
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  updateRegistrationSettings,
};
