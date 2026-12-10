import { AppError } from "../../errors/app.error.js";
import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import publishingRepository from "./publishing.repository.js";

const ACTIONS = {
  publish: {
    to: "published",
    from: ["draft"],
    needsReady: true,
    hints: {
      closed:
        'Registrations are closed. Use "reopen registrations" to open them again',
    },
  },
  unpublish: {
    to: "draft",
    from: ["published", "closed"],
    hints: {},
  },
  close: {
    to: "closed",
    from: ["published"],
    hints: {
      draft: "Only a published event can have its registrations closed",
    },
  },
  reopen: {
    to: "published",
    from: ["closed"],
    needsReady: true,
    hints: {},
  },
};

export function getPublishProblems(event, now = new Date()) {
  const problems = [];

  if (!event.ticketCategories?.length) {
    problems.push({
      path: "ticketCategories",
      message: "Add at least one ticket category",
    });
  }

  if (event.registrationEnd && new Date(event.registrationEnd) <= now) {
    problems.push({
      path: "registrationEnd",
      message:
        "The registration end date has already passed. Extend it or clear it",
    });
  }

  const hero = event.landingPage?.sections?.find(
    (section) => section.type === "hero",
  );
  if (!hero?.data?.heading?.trim()) {
    problems.push({
      path: "landingPage.hero.heading",
      message: "Add a heading to the landing page",
    });
  }

  return problems;
}

const toResult = (event) => {
  const clientUrl = (process.env.CLIENT_URL || "").replace(/\/+$/, "");
  return {
    event: {
      _id: event._id,
      slug: event.slug,
      status: event.status,
      publicPath: `/event/${event.slug}`,
      publicUrl: clientUrl ? `${clientUrl}/event/${event.slug}` : null,
    },
  };
};

async function changeStatus(orgId, eventId, actionName) {
  const action = ACTIONS[actionName];

  const event = await publishingRepository.findOwnedEvent(eventId, orgId);
  if (!event) throw new NotFoundError("Event not found");

  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be changed");
  }
  if (event.status === action.to) return toResult(event);

  if (!action.from.includes(event.status)) {
    throw new ConflictError(
      action.hints[event.status] ??
        `Can't ${actionName} an event that is ${event.status}`,
    );
  }

  if (action.needsReady) {
    if (event.takedown?.isTakenDown) {
      throw new AppError(
        "This event was taken down by the platform administrator and can't be published",
        403,
      );
    }
    const problems = getPublishProblems(event);
    if (problems.length > 0) {
      throw new ValidationError("This event isn't ready to be published", {
        details: problems,
      });
    }
  }

  const updated = await publishingRepository.transitionStatus(eventId, orgId, {
    from: action.from,
    to: action.to,
    requireCategories: Boolean(action.needsReady),
  });
  if (!updated) {
    throw new ConflictError(
      "The event changed while saving. Reload and try again",
    );
  }

  return toResult(updated);
}

export default {
  publish: (orgId, eventId) => changeStatus(orgId, eventId, "publish"),
  unpublish: (orgId, eventId) => changeStatus(orgId, eventId, "unpublish"),
  close: (orgId, eventId) => changeStatus(orgId, eventId, "close"),
  reopen: (orgId, eventId) => changeStatus(orgId, eventId, "reopen"),
};
