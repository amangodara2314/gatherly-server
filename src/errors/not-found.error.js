import { AppError } from "./app.error.js";

export class NotFoundError extends AppError {
  constructor(resource = "Resource", details = {}) {
    super(`${resource} not found`, 404, { code: "NOT_FOUND", details });
  }
}
