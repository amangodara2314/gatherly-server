import formBuilderService from "./form-builder.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const updateFormFields = async (req, res) => {
  const result = await formBuilderService.updateFormFields(
    req.user.orgId,
    req.validated.params.id,
    req.validated.body,
  );
  return successResponse(res, 200, result, "Registration form updated");
};

export default { updateFormFields };
