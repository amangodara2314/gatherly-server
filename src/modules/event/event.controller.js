import eventService from "./event.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const createEvent = async (req, res) => {
  const event = await eventService.createEvent(req.user.orgId, {
    ...req.validated.body,
    ...req.uploads,
  });
  return successResponse(res, 201, { event }, "Event created as a draft");
};

const listEvents = async (req, res) => {
  const result = await eventService.listEvents(
    req.user.orgId,
    req.validated.query,
  );
  return successResponse(res, 200, result, "Events fetched successfully");
};

const getEvent = async (req, res) => {
  const event = await eventService.getEvent(
    req.user.orgId,
    req.validated.params.id,
  );
  return successResponse(res, 200, { event }, "Event fetched successfully");
};

const updateEvent = async (req, res) => {
  const event = await eventService.updateEvent(
    req.user.orgId,
    req.validated.params.id,
    { ...req.validated.body, ...req.uploads },
  );
  return successResponse(res, 200, { event }, "Event updated successfully");
};

export default { createEvent, listEvents, getEvent, updateEvent };
