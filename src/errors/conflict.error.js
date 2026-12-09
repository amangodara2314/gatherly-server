import { AppError } from "./app.error.js";

export class ConflictError extends AppError {
  constructor(message = "Conflict", details = {}) {
    super(message, 409, { code: "CONFLICT", ...details });
  }
}
