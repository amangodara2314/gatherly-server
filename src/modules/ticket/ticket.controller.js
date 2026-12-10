import ticketsService from "./tickets.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const createTicketCategory = async (req, res) => {
  const result = await ticketsService.createTicketCategory(
    req.user.orgId,
    req.validated.params.id,
    req.validated.body,
  );
  return successResponse(res, 201, result, "Ticket category created");
};

const updateTicketCategory = async (req, res) => {
  const { id, categoryId } = req.validated.params;
  const result = await ticketsService.updateTicketCategory(
    req.user.orgId,
    id,
    categoryId,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Ticket category updated");
};

const deleteTicketCategory = async (req, res) => {
  const { id, categoryId } = req.validated.params;
  const result = await ticketsService.deleteTicketCategory(
    req.user.orgId,
    id,
    categoryId,
  );
  return successResponse(res, 200, result, "Ticket category deleted");
};

const updateRegistrationSettings = async (req, res) => {
  const result = await ticketsService.updateRegistrationSettings(
    req.user.orgId,
    req.validated.params.id,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Registration settings updated");
};

export default {
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  updateRegistrationSettings,
};
