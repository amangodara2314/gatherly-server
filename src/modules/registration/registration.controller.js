import registrationService from "./registration.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const register = async (req, res) => {
  const result = await registrationService.register(
    req.validated.params.slug,
    req.validated.body,
  );
  res.set("Cache-Control", "no-store");
  return successResponse(res, 201, result, "Registration successful");
};

const getConfirmation = async (req, res) => {
  const result = await registrationService.getConfirmation(
    req.validated.params.registrationId,
  );
  res.set("Cache-Control", "no-store");
  return successResponse(res, 200, result, "Registration fetched successfully");
};

export default { register, getConfirmation };
