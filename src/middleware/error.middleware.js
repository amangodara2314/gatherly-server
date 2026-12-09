import { AppError } from "../errors/app.error.js";

export default function errorMiddleware(err, req, res, next) {
  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json({ message: err.message, success: false, details: err.details });
  }

  console.error(err);
  return res
    .status(500)
    .json({ message: "Internal Server Error", success: false });
}
