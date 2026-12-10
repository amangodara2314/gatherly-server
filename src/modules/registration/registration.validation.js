import { z } from "zod";
import { REGISTRATION_ID_REGEX } from "../../utils/registrationId.js";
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
