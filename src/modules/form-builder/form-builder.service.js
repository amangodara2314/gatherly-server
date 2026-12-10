import { ConflictError } from "../../errors/conflict.error.js";
import { NotFoundError } from "../../errors/not-found.error.js";
import { ValidationError } from "../../errors/validation.error.js";
import { toFieldKey } from "../../utils/fieldKey.js";
import formBuilderRepository from "./form-builder.repository.js";
import { CHOICE_TYPES, LIMIT_TYPES } from "./form-builder.validation.js";

function buildField(input, key, existing) {
  const field = {
    key,
    label: input.label,
    type: input.type,
    isRequired: input.isRequired,
  };

  if (input.placeholder) field.placeholder = input.placeholder;
  if (CHOICE_TYPES.includes(input.type)) field.options = input.options;
  if (LIMIT_TYPES.includes(input.type)) {
    if (input.min != null) field.min = input.min;
    if (input.max != null) field.max = input.max;
  }

  if (existing?.mapsTo) field.mapsTo = existing.mapsTo;
  if (existing?.locked) field.locked = true;

  return field;
}

async function updateFormFields(orgId, eventId, input) {
  const event = await formBuilderRepository.findOwnedEvent(eventId, orgId);
  if (!event) throw new NotFoundError("Event not found");
  if (event.status === "cancelled") {
    throw new ConflictError("A cancelled event can't be edited");
  }

  const stored = new Map(event.formFields.map((field) => [field.key, field]));
  const hasRegistrations = event.registeredCount > 0;

  for (const field of input.fields) {
    if (field.key && !stored.has(field.key)) {
      throw new ValidationError(
        `Unknown field "${field.key}". New fields must be sent without a key`,
      );
    }
  }

  const keptKeys = new Set(input.fields.filter((f) => f.key).map((f) => f.key));
  const takenKeys = new Set(keptKeys);

  for (const field of event.formFields) {
    if (field.locked && !keptKeys.has(field.key)) {
      throw new ValidationError(
        `"${field.label}" is a built-in field and can't be removed`,
      );
    }
  }

  let changesStructure = false;

  const formFields = input.fields.map((field) => {
    const existing = field.key ? stored.get(field.key) : undefined;

    if (existing?.locked) {
      if (field.type !== existing.type) {
        throw new ValidationError(
          `"${existing.label}" is a built-in field. Its type can't be changed`,
        );
      }
      if (existing.isRequired && !field.isRequired) {
        throw new ValidationError(`"${existing.label}" must stay required`);
      }
    }
    if (existing && field.type !== existing.type) changesStructure = true;

    const key = existing ? existing.key : toFieldKey(field.label, takenKeys);
    return buildField(field, key, existing);
  });

  const removedKeys = [...stored.keys()].filter((key) => !keptKeys.has(key));
  if (removedKeys.length > 0) changesStructure = true;

  if (hasRegistrations && changesStructure) {
    throw new ConflictError(
      "People have already registered, so fields can't be removed or changed to a different type. You can still add fields, rename them, reorder them or change options and rules",
    );
  }

  const updated = await formBuilderRepository.replaceFormFields(
    eventId,
    orgId,
    formFields,
    { requireNoRegistrations: changesStructure },
  );
  if (!updated) {
    throw new ConflictError(
      "Someone just registered, so these changes can't be applied. Reload and try again",
    );
  }

  return { formFields: updated.formFields };
}

export default { updateFormFields };
