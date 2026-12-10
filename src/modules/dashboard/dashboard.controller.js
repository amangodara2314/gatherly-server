import dashboardService from "./dashboard.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const getDashboard = async (req, res) => {
  const data = await dashboardService.getDashboard(req.user.orgId);
  return successResponse(res, 200, data, "Dashboard fetched successfully");
};

export default { getDashboard };
