import { z } from "zod";
import { REGISTRATION_ID_REGEX } from "../../utils/registrationId.js";
import { objectIdSchema } from "../../utils/validators.js";
import { publicEventParamsSchema } from "../public-events/public-events.validation.js";

export const registerSchema = z.object({
  ticketCategoryId: z
    .string("Choose a ticket category")
    .regex(/^[a-f\d]{24}$/i, "Choose a valid ticket category"),
  answers: z
    .record(z.string(), z.unknown(), "Answers must be an object")
    .refine((answers) => Object.keys(answers).length <= 50, "Too many answers"),
});

export const registerRequest = z.object({
  params: publicEventParamsSchema,
  body: registerSchema,
});

export const registrationIdParamsSchema = z.object({
  registrationId: z
    .string("Registration ID must be text")
    .trim()
    .toUpperCase()
    .regex(REGISTRATION_ID_REGEX, "Invalid registration ID"),
});

export const registrationConfirmationRequest = z.object({
  params: registrationIdParamsSchema,
});

const utcDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid date");

const listEventRegistrationsQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(100).optional(),
    ticketCategoryId: objectIdSchema.optional(),
    from: utcDateSchema.optional(),
    to: utcDateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    path: ["to"],
    message: "`to` must be on or after `from`",
  });

export const listEventRegistrationsRequest = z.object({
  params: z.object({ id: objectIdSchema }),
  query: listEventRegistrationsQuerySchema,
});
