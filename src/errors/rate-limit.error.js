import { AppError } from "./app.error.js";

export class RateLimitError extends AppError {
  constructor(
    message = "Too many requests. Please try again later",
    details = {},
  ) {
    super(message, 429, { code: "RATE_LIMIT", ...details });
  }
}
