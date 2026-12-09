import { AppError } from "./app.error.js";

export class UnauthorizedError extends AppError {
  constructor(message = "You are not unauthorized", details = {}) {
    super(message, 403, { code: "UNAUTHORIZED", details });
  }
}
