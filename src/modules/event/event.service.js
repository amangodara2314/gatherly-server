import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import { defaultSections } from "../../constants/landingPageDefaults.js";
import { slugify, randomSuffix } from "../../utils/slug.js";
import { isDuplicateKeyError } from "../../utils/mongoErrors.js";
import { escapeRegex, startOfTodayUTC } from "../../utils/queryHelpers.js";
import { deleteImageByUrl } from "../../utils/cloudinary.js";
import eventRepository from "./event.repository.js";

const IMAGE_FIELDS = ["bannerUrl", "logoUrl"];
const NESTED_FIELDS = ["organizer", "contact"];

const removeNullish = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, v]) => v != null));

const removeUndefined = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined));

function cleanForCreate(input) {
  return {
    ...removeNullish(input),
    organizer: removeNullish(input.organizer),
    contact: removeNullish(input.contact),
  };
}

function buildInitialLandingPage(details) {
  const sections = defaultSections();

  for (const section of sections) {
    if (section.type === "hero") {
      section.data.heading = details.name;
      section.data.subheading = (details.description || "").slice(0, 160);
    }
    if (section.type === "about") {
      section.data.body = details.description || "";
    }
    if (section.type === "contact") {
      section.data.email = details.contact?.email || "";
      section.data.phone = details.contact?.phone || "";
    }
  }

  return { sections };
}

function flattenNested(changes) {
  const out = {};
  for (const [key, value] of Object.entries(changes)) {
    if (NESTED_FIELDS.includes(key) && value) {
      for (const [k, v] of Object.entries(removeUndefined(value))) {
        out[`${key}.${k}`] = v;
      }
    } else {
      out[key] = value;
    }
  }
  return out;
}

async function createEvent(orgId, input) {
  const details = cleanForCreate(input);
  const baseSlug = slugify(details.name);

  let slug = (await eventRepository.slugExists(baseSlug))
    ? `${baseSlug}-${randomSuffix()}`
    : baseSlug;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const event = await eventRepository.createEvent({
        ...details,
        orgId,
        slug,
        status: "draft",
        landingPage: buildInitialLandingPage(details),
      });
      return event.toObject({ versionKey: false });
    } catch (error) {
      if (!isDuplicateKeyError(error, "slug")) throw error;
      slug = `${baseSlug}-${randomSuffix()}`;
    }
  }

  throw new ConflictError(
    "Could not generate a unique event link. Please try again.",
  );
}

async function getEvent(orgId, eventId) {
  const event = await eventRepository.findOwnedEvent(eventId, orgId);
  if (!event) throw new NotFoundError("Event");
  return event;
}

async function updateEvent(orgId, eventId, input) {
  const { removeBanner, removeLogo, ...patch } = input;
  const existing = await getEvent(orgId, eventId);

  if (existing.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }

  const changes = removeUndefined(patch);

  if (removeBanner && changes.bannerUrl === undefined) changes.bannerUrl = null;
  if (removeLogo && changes.logoUrl === undefined) changes.logoUrl = null;

  if (Object.keys(changes).length === 0) {
    throw new ValidationError("Send at least one field or image to update");
  }

  const updated = await eventRepository.updateOwnedEvent(
    eventId,
    orgId,
    flattenNested(changes),
  );
  if (!updated) throw new NotFoundError("Event");

  for (const field of IMAGE_FIELDS) {
    if (existing[field] && existing[field] !== updated[field]) {
      await deleteImageByUrl(existing[field]);
    }
  }

  return updated;
}

async function listEvents(orgId, query) {
  const { q, status, when, page, limit } = query;

  const filter = { orgId };
  if (status) filter.status = status;
  if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };

  const today = startOfTodayUTC();
  let sort = { createdAt: -1, _id: -1 };

  if (when === "upcoming") {
    filter.date = { $gte: today };
    sort = { date: 1, _id: 1 };
  } else if (when === "past") {
    filter.date = { $lt: today };
    sort = { date: -1, _id: -1 };
  }

  const { items, total } = await eventRepository.listOwnedEvents({
    filter,
    sort,
    skip: (page - 1) * limit,
    limit,
  });

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export default { createEvent, getEvent, updateEvent, listEvents };
