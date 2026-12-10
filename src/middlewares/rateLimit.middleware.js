import rateLimit from "express-rate-limit";

const limiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many attempts. Please try again in a few minutes.",
});

export const registrationLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many registration attempts. Please try again in a few minutes.",
});
