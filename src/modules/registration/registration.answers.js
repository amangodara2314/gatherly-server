import { z } from "zod";
import { emailSchema, phoneSchema } from "../../utils/validators.js";

// Hard ceilings so nobody can store megabytes in a "short text" field
const TEXT_MAX = 500;
const TEXTAREA_MAX = 5000;

const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// The Zod schema for ONE value of a field, chosen by the field's type.
// It only ever sees a value that is present; "required" is handled by the caller.
function schemaFor(field) {
  const { label, type, options = [], min, max } = field;

  switch (type) {
    case "text":
    case "textarea": {
      const ceiling = type === "text" ? TEXT_MAX : TEXTAREA_MAX;
      const limit = Math.min(max ?? ceiling, ceiling);
      let schema = z.string(`${label} must be text`).trim();
      if (min != null) schema = schema.min(min, `${label} must be at least ${min} characters`);
      return schema.max(limit, `${label} must be at most ${limit} characters`);
    }

    case "email":
      return emailSchema;

    case "phone":
      return phoneSchema;

    case "number": {
      let schema = z.number(`${label} must be a number`);
      if (min != null) schema = schema.min(min, `${label} must be at least ${min}`);
      if (max != null) schema = schema.max(max, `${label} must be at most ${max}`);
      // forms send numbers as strings; "" is handled before we get here
      return z.preprocess(
        (value) => (typeof value === "string" ? Number(value.trim()) : value),
        schema,
      );
    }

    case "dropdown":
    case "radio":
      return z
        .string(`${label}: choose one of the options`)
        .refine((value) => options.includes(value), `${label}: choose one of the options`);

    case "checkbox":
      return z.preprocess(
        (value) => (typeof value === "string" ? [value] : value),
        z
          .array(z.string(), `${label}: choose from the options`)
          .refine(
            (list) => list.every((item) => options.includes(item)),
            `${label}: choose only from the options`,
          )
          .transform((list) => [...new Set(list)]),
      );

    case "date":
      return z
        .string(`${label} must be a date`)
        .trim()
        .refine(isRealDate, `${label} must be a valid date (YYYY-MM-DD)`);

    default:
      return z.never(`${label} has an unsupported type`);
  }
}

/**
 * Checks the visitor's answers against the event's registration form.
 *  - only fields that are in the form are kept; anything else is dropped
 *  - required fields must be present, optional empty ones are left out
 *  - every problem is reported at once, not just the first
 * Returns { answers, issues } where issues are { path, message }.
 */
export function validateAnswers(formFields, rawAnswers) {
  const answers = {};
  const issues = [];

  for (const field of formFields) {
    // own properties only, so a field called "constructor" can't read Object.prototype
    const value = Object.hasOwn(rawAnswers, field.key) ? rawAnswers[field.key] : undefined;

    if (isEmpty(value)) {
      if (field.isRequired) {
        issues.push({ path: `answers.${field.key}`, message: `${field.label} is required` });
      }
      continue;
    }

    const result = schemaFor(field).safeParse(value);
    if (result.success) {
      answers[field.key] = result.data;
    } else {
      issues.push({ path: `answers.${field.key}`, message: result.error.issues[0].message });
    }
  }

  return { answers, issues };
}

/**
 * name / email / phone are copied out of the answers (using each field's
 * `mapsTo`) so participants can be searched and emailed without digging
 * through `answers`.
 */
export function pickContact(formFields, answers) {
  const contact = {};
  for (const field of formFields) {
    if (field.mapsTo && answers[field.key] !== undefined) {
      contact[field.mapsTo] = answers[field.key];
    }
  }
  return contact;
}
