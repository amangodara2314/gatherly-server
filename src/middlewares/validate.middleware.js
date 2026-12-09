import { ValidationError } from "../errors/validation.error.js";

export function validate(schema) {
  return (req, res, next) => {
    const validated = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    if (!validated.success) {
      const details = validated.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return next(new ValidationError("Validation failed", { details }));
    }

    req.validated = validated.data;

    return next();
  };
}
