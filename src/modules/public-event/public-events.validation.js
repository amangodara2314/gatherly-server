import { z } from "zod";

export const publicEventParamsSchema = z.object({
  slug: z
    .string("Event link must be text")
    .trim()
    .toLowerCase()
    .min(1, "Event link is required")
    .max(80, "Event link is too long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid event link"),
});

export const publicEventRequest = z.object({ params: publicEventParamsSchema });
