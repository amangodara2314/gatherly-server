import express from "express";
import publicEventsController from "./public-events.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { publicEventRequest } from "./public-events.validation.js";

const publicEventsRouter = express.Router();

publicEventsRouter.get(
  "/:slug",
  validate(publicEventRequest),
  publicEventsController.getPublicEvent,
);

export default publicEventsRouter;
