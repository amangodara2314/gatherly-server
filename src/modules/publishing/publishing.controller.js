import publishingService from "./publishing.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const action = (name, message) => async (req, res) => {
  const result = await publishingService[name](req.user.orgId, req.validated.params.id);
  return successResponse(res, 200, result, message);
};

export default {
  publish: action("publish", "Event published"),
  unpublish: action("unpublish", "Event unpublished"),
  close: action("close", "Registrations closed"),
  reopen: action("reopen", "Registrations reopened"),
};
