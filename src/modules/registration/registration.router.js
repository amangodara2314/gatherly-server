import express from "express";
import registrationController from "./registration.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { registrationLimiter } from "../../middlewares/rateLimit.middleware.js";
import {
  registerRequest,
  registrationConfirmationRequest,
} from "./registration.validation.js";

const registrationRouter = express.Router();

registrationRouter.post(
  "/events/:slug/register",
  registrationLimiter,
  validate(registerRequest),
  registrationController.register,
);

registrationRouter.get(
  "/registrations/:registrationId",
  validate(registrationConfirmationRequest),
  registrationController.getConfirmation,
);

export default registrationRouter;
