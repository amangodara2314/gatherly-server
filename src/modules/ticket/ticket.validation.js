import { z } from "zod";
import { objectIdSchema } from "../../utils/validators.js";

export const MAX_TICKET_CATEGORIES = 10;

const hasAtLeastOneField = (data) => Object.keys(data).length > 0;

// params
export const eventIdSchema = z.object({ id: objectIdSchema });

export const ticketCategoryIdSchema = z.object({
  id: objectIdSchema,
  categoryId: objectIdSchema,
});

// ticket category
export const createTicketCategorySchema = z.object({
  name: z
    .string("Category name must be a string")
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name must be at most 60 characters"),
  description: z
    .string("Description must be a string")
    .trim()
    .max(200, "Description must be at most 200 characters")
    .optional(),
  quantity: z
    .number("Quantity must be a number")
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(100000, "Quantity is too large"),
});

export const updateTicketCategorySchema = createTicketCategorySchema
  .partial()
  .refine(hasAtLeastOneField, "Send at least one field to update");

const dateTimeWithZone = z.iso
  .datetime({
    offset: true,
    error: "Use a date and time with a time zone, e.g. 2027-03-01T09:00:00Z",
  })
  .transform((value) => new Date(value));

export const registrationSettingsSchema = z
  .object({
    registrationStart: dateTimeWithZone.nullable().optional(),
    registrationEnd: dateTimeWithZone.nullable().optional(),
    maxRegistrations: z
      .number("Maximum registrations must be a number")
      .int("Maximum registrations must be a whole number")
      .min(1, "Maximum registrations must be at least 1")
      .max(1000000, "Maximum registrations is too large")
      .nullable()
      .optional(),
  })
  .refine(hasAtLeastOneField, "Send at least one field to update")
  .refine(
    (data) =>
      !data.registrationStart ||
      !data.registrationEnd ||
      data.registrationEnd > data.registrationStart,
    {
      path: ["registrationEnd"],
      message: "Registration must end after it starts",
    },
  );

export const createTicketCategoryRequest = z.object({
  params: eventIdSchema,
  body: createTicketCategorySchema,
});

export const updateTicketCategoryRequest = z.object({
  params: ticketCategoryIdSchema,
  body: updateTicketCategorySchema,
});

export const deleteTicketCategoryRequest = z.object({
  params: ticketCategoryIdSchema,
});

export const registrationSettingsRequest = z.object({
  params: eventIdSchema,
  body: registrationSettingsSchema,
});
