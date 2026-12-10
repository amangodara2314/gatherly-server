import express from "express";
import ticketsController from "./tickets.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createTicketCategoryRequest,
  updateTicketCategoryRequest,
  deleteTicketCategoryRequest,
  registrationSettingsRequest,
} from "./tickets.validation.js";

const ticketsRouter = express.Router({ mergeParams: true });

ticketsRouter.post(
  "/ticket-categories",
  validate(createTicketCategoryRequest),
  ticketsController.createTicketCategory,
);
ticketsRouter.patch(
  "/ticket-categories/:categoryId",
  validate(updateTicketCategoryRequest),
  ticketsController.updateTicketCategory,
);
ticketsRouter.delete(
  "/ticket-categories/:categoryId",
  validate(deleteTicketCategoryRequest),
  ticketsController.deleteTicketCategory,
);
ticketsRouter.patch(
  "/registration-settings",
  validate(registrationSettingsRequest),
  ticketsController.updateRegistrationSettings,
);

export default ticketsRouter;
