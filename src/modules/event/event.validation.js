import { z } from "zod";
import { EVENT_MODES, EVENT_STATUS } from "../../constants/models.js";
import {
  objectIdSchema,
  emailSchema,
  phoneSchema,
  httpUrlSchema,
  nullable,
} from "../../utils/validators.js";

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;

const dateOnly = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .transform((value, ctx) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date" });
      return z.NEVER;
    }
    return date;
  });

const time = z.string().regex(TIME_24H, "Use 24-hour HH:mm format, e.g. 14:30");

const organizerSchema = z.object({
  name: z.string().trim().min(2, "Organizer name is required").max(100),
  email: nullable(emailSchema),
});

const contactSchema = z.object({
  email: emailSchema,
  phone: nullable(phoneSchema),
});

const createEventSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Event name must be at least 3 characters")
    .max(150),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().max(60).optional(),
  date: dateOnly,
  startTime: time,
  endTime: time,
  mode: z.enum(EVENT_MODES),
  venue: z.string().trim().max(250).optional(),
  meetingLink: nullable(httpUrlSchema),
  organizer: organizerSchema,
  contact: contactSchema,
});

export const createEventRequest = z.object({ body: createEventSchema });

export const updateEventSchema = createEventSchema.partial().extend({
  organizer: organizerSchema.partial().optional(),
  contact: contactSchema.partial().optional(),
  removeBanner: z.stringbool().optional(),
  removeLogo: z.stringbool().optional(),
});

export const eventIdParamsSchema = z.object({ id: objectIdSchema });

export const updateEventRequest = z.object({
  params: eventIdParamsSchema,
  body: updateEventSchema,
});

export const eventIdRequest = z.object({ params: eventIdParamsSchema });

export const listEventsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(EVENT_STATUS).optional(),
  when: z.enum(["upcoming", "past"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listEventsRequest = z.object({ query: listEventsQuerySchema });
