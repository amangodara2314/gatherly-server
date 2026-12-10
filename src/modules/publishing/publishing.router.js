import express from "express";
import publishingController from "./publishing.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { eventActionRequest } from "./publishing.validation.js";

const publishingRouter = express.Router({ mergeParams: true });

publishingRouter.post(
  "/publish",
  validate(eventActionRequest),
  publishingController.publish,
);
publishingRouter.post(
  "/unpublish",
  validate(eventActionRequest),
  publishingController.unpublish,
);
publishingRouter.post(
  "/close-registrations",
  validate(eventActionRequest),
  publishingController.close,
);
publishingRouter.post(
  "/reopen-registrations",
  validate(eventActionRequest),
  publishingController.reopen,
);

export default publishingRouter;
