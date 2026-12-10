import { z } from "zod";
import { FIELD_TYPES } from "../../constants/models.js";
import { objectIdSchema } from "../../utils/validators.js";
import { KEY_REGEX } from "../../utils/fieldKey.js";

export const MAX_FIELDS = 30;
export const CHOICE_TYPES = ["dropdown", "radio", "checkbox"];
export const LIMIT_TYPES = ["text", "textarea", "number"];

export const eventIdSchema = z.object({ id: objectIdSchema });

export const formFieldSchema = z
  .object({
    key: z
      .string("Field key must be a string")
      .regex(KEY_REGEX, "Invalid field key")
      .optional(),
    label: z
      .string("Label must be a string")
      .trim()
      .min(1, "Label is required")
      .max(100, "Label must be at most 100 characters"),
    type: z.enum(FIELD_TYPES, "Choose a valid field type"),
    isRequired: z.boolean("isRequired must be true or false").default(false),
    placeholder: z
      .string("Placeholder must be a string")
      .trim()
      .max(150, "Placeholder must be at most 150 characters")
      .nullish(),
    options: z
      .array(
        z
          .string("Each option must be text")
          .trim()
          .min(1, "Options can't be empty")
          .max(100, "An option must be at most 100 characters"),
        "Options must be a list",
      )
      .max(30, "At most 30 options")
      .nullish(),
    min: z
      .number("Minimum must be a number")
      .finite("Minimum must be a finite number")
      .nullish(),
    max: z
      .number("Maximum must be a number")
      .finite("Maximum must be a finite number")
      .nullish(),
  })
  .superRefine((field, ctx) => {
    const issue = (path, message) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (CHOICE_TYPES.includes(field.type)) {
      const options = field.options ?? [];
      const needed = field.type === "checkbox" ? 1 : 2;

      if (options.length < needed) {
        issue(
          "options",
          `Add at least ${needed} option${needed > 1 ? "s" : ""}`,
        );
      }
      const lowered = options.map((option) => option.toLowerCase());
      if (new Set(lowered).size !== lowered.length) {
        issue("options", "Options must be different from each other");
      }
    }

    if (LIMIT_TYPES.includes(field.type)) {
      if (field.min != null && field.max != null && field.min > field.max) {
        issue("min", "Minimum can't be greater than maximum");
      }
      if (field.type !== "number") {
        for (const name of ["min", "max"]) {
          const value = field[name];
          if (value != null && (!Number.isInteger(value) || value < 0)) {
            issue(name, "Length limits must be whole numbers, 0 or more");
          }
        }
      }
    }
  });

export const updateFormFieldsSchema = z
  .object({
    fields: z
      .array(formFieldSchema, "Fields must be a list")
      .min(1, "A form needs at least one field")
      .max(MAX_FIELDS, `A form can have at most ${MAX_FIELDS} fields`),
  })
  .superRefine((data, ctx) => {
    const seen = new Set();
    data.fields.forEach((field, index) => {
      if (!field.key) return;
      if (seen.has(field.key)) {
        ctx.addIssue({
          code: "custom",
          path: ["fields", index, "key"],
          message: `Field "${field.key}" appears more than once`,
        });
      }
      seen.add(field.key);
    });
  });

export const updateFormFieldsRequest = z.object({
  params: eventIdSchema,
  body: updateFormFieldsSchema,
});
