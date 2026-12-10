import publicEventsService from "./public-events.service.js";
import { successResponse } from "../../utils/responseHelpers.js";

const getPublicEvent = async (req, res) => {
  const result = await publicEventsService.getPublicEvent(
    req.validated.params.slug,
  );

  res.set("Cache-Control", "no-store");
  return successResponse(res, 200, result, "Event fetched successfully");
};

export default { getPublicEvent };
