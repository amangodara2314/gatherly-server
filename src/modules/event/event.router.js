import express from "express";
import eventController from "./event.controller.js";
import authenticate from "../../middlewares/authenticate.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  acceptImages,
  storeImages,
  cleanupUploadsOnError,
} from "../../middlewares/upload.middleware.js";
import {
  createEventRequest,
  updateEventRequest,
  eventIdRequest,
  listEventsRequest,
} from "./event.validation.js";
import formBuilderRouter from "../form-builder/form-builder.router.js";
import ticketsRouter from "../ticket/ticket.router.js";
import publishingRouter from "../publishing/publishing.router.js";
import landingPageRouter from "../landing-page/landingPage.router.js";
import registrationController from "../registration/registration.controller.js";
import { listEventRegistrationsRequest } from "../registration/registration.validation.js";

const eventRouter = express.Router();

const EVENT_IMAGES = {
  fields: { banner: "bannerUrl", logo: "logoUrl" },
  folder: (req) => `events/${req.user.orgId}`,
};

eventRouter.use(authenticate);

eventRouter.post(
  "/",
  acceptImages("banner", "logo"),
  validate(createEventRequest),
  storeImages(EVENT_IMAGES),
  eventController.createEvent,
);

eventRouter.get("/", validate(listEventsRequest), eventController.listEvents);

eventRouter.get("/:id", validate(eventIdRequest), eventController.getEvent);

eventRouter.put(
  "/:id",
  acceptImages("banner", "logo"),
  validate(updateEventRequest),
  storeImages(EVENT_IMAGES),
  eventController.updateEvent,
);

eventRouter.get(
  "/:id/registrations",
  validate(listEventRegistrationsRequest),
  registrationController.listEventRegistrations,
);

eventRouter.use("/:id/form-fields", formBuilderRouter);
eventRouter.use("/:id/landing-page", landingPageRouter);
eventRouter.use("/:id", ticketsRouter);
eventRouter.use("/:id", publishingRouter);

eventRouter.use(cleanupUploadsOnError);

export default eventRouter;
