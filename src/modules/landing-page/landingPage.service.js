import { randomUUID } from "node:crypto";
import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import { deleteImageByUrl, publicIdFromUrl } from "../../utils/cloudinary.js";
import landingPageRepository from "./landingPage.repository.js";
import { sectionSchema } from "./landingPage.validation.js";

const LIVE_STATUSES = ["published", "closed"];

const IMAGE_FIELD_BY_SECTION = { speakers: "photoUrl", sponsors: "logoUrl" };

/* ---------- helpers ---------- */
function toValidationError(error, prefix = "") {
  const details = error.issues.map((issue) => ({
    path: [prefix, ...issue.path].filter(Boolean).join("."),
    message: issue.message,
  }));
  return new ValidationError("Validation failed", { details });
}

function imageUrlsOf(sections) {
  const urls = new Set();
  for (const section of sections) {
    const field = IMAGE_FIELD_BY_SECTION[section.type];
    if (!field) continue;
    for (const item of section.data?.items ?? []) {
      if (item?.[field]) urls.add(item[field]);
    }
  }
  return urls;
}

const ownFolder = (orgId) => `events/${orgId}/`;

function assertOwnImages(orgId, sections) {
  for (const url of imageUrlsOf(sections)) {
    const publicId = publicIdFromUrl(url);
    if (!publicId || !publicId.startsWith(ownFolder(orgId))) {
      throw new ValidationError(
        "Images must be uploaded through the landing-page image endpoint",
      );
    }
  }
}

function assertHeroReady(status, sections) {
  if (!LIVE_STATUSES.includes(status)) return;
  const hero = sections.find((s) => s.type === "hero");
  if (!hero?.data?.heading?.trim()) {
    throw new ConflictError(
      "A published event needs a hero heading. Unpublish the event first or set a heading.",
    );
  }
}

async function removeUnusedImages(orgId, event, before, after) {
  const keep = new Set([
    event.bannerUrl,
    event.logoUrl,
    ...(event.galleryUrls ?? []),
    ...imageUrlsOf(after),
  ]);

  for (const url of imageUrlsOf(before)) {
    if (keep.has(url)) continue;
    if (publicIdFromUrl(url)?.startsWith(ownFolder(orgId))) {
      await deleteImageByUrl(url);
    }
  }
}

async function getOwned(orgId, eventId) {
  const event = await landingPageRepository.findOwnedEvent(eventId, orgId);
  if (!event) throw new NotFoundError("Event");
  return event;
}

const present = (event) => ({
  eventId: String(event._id),
  slug: event.slug,
  status: event.status,
  landingPage: event.landingPage,
});

async function getLandingPage(orgId, eventId) {
  return present(await getOwned(orgId, eventId));
}

async function assertEventEditable(orgId, eventId) {
  const ok = await landingPageRepository.isEditableEvent(eventId, orgId);
  if (!ok) throw new NotFoundError("Event");
}

async function updateTheme(orgId, eventId, input) {
  const event = await getOwned(orgId, eventId);
  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }

  const changes = {};
  if (input.template) changes["landingPage.template"] = input.template;
  for (const [key, value] of Object.entries(input.theme ?? {})) {
    if (value !== undefined) changes[`landingPage.theme.${key}`] = value;
  }

  if (Object.keys(changes).length === 0) {
    throw new ValidationError("Send at least one theme field to update");
  }

  const updated = await landingPageRepository.updateLandingPage(
    eventId,
    orgId,
    changes,
  );
  if (!updated) throw new NotFoundError("Event");
  return present(updated);
}

async function replaceSections(orgId, eventId, { sections }) {
  const event = await getOwned(orgId, eventId);
  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }

  const current = new Map(event.landingPage.sections.map((s) => [s.id, s]));

  const next = sections.map((section) => {
    if (section.id) {
      const existing = current.get(section.id);
      if (!existing || existing.type !== section.type) {
        throw new ValidationError(
          `Unknown section id for "${section.type}". Omit the id to add a new section.`,
        );
      }
    }
    return {
      id: section.id ?? randomUUID(),
      type: section.type,
      enabled: section.enabled,
      data: section.data,
    };
  });

  assertHeroReady(event.status, next);
  assertOwnImages(orgId, next);

  const updated = await landingPageRepository.updateLandingPage(
    eventId,
    orgId,
    { "landingPage.sections": next },
  );
  if (!updated) throw new NotFoundError("Event");

  await removeUnusedImages(orgId, event, event.landingPage.sections, next);
  return present(updated);
}

async function updateSection(orgId, eventId, sectionId, input) {
  const event = await getOwned(orgId, eventId);
  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }

  const sections = event.landingPage.sections;
  const current = sections.find((s) => s.id === sectionId);
  if (!current) throw new NotFoundError("Section");

  if (input.enabled === undefined && input.data === undefined) {
    throw new ValidationError("Send `enabled` and/or `data` to update");
  }
  if (input.enabled === false && current.type === "hero") {
    throw new ConflictError("The hero section can't be disabled");
  }

  const parsed = sectionSchema.safeParse({
    id: current.id,
    type: current.type,
    enabled: input.enabled ?? current.enabled,
    data: { ...current.data, ...input.data },
  });
  if (!parsed.success) throw toValidationError(parsed.error, "body");

  const section = parsed.data;
  const after = sections.map((s) => (s.id === sectionId ? section : s));

  assertHeroReady(event.status, after);
  assertOwnImages(orgId, [section]);

  const updated = await landingPageRepository.updateSection(
    eventId,
    orgId,
    sectionId,
    section,
  );
  if (!updated) throw new NotFoundError("Section");

  await removeUnusedImages(orgId, event, sections, after);

  return {
    eventId: String(updated._id),
    section: updated.landingPage.sections.find((s) => s.id === sectionId),
  };
}

export default {
  getLandingPage,
  updateTheme,
  replaceSections,
  updateSection,
  assertEventEditable,
};
