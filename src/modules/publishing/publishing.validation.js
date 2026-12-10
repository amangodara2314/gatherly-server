import { z } from "zod";
import { objectIdSchema } from "../../utils/validators.js";

export const eventIdSchema = z.object({ id: objectIdSchema });

// publish, unpublish, close and reopen take no body, only the event id
export const eventActionRequest = z.object({ params: eventIdSchema });
