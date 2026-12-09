import jwt from "jsonwebtoken";
import authConfig from "../config/auth.config.js";

const secret = process.env.ACCESS_TOKEN_SECRET || "";
const expiresIn = authConfig.ACCESS_TOKEN_EXPIRY;

if (!secret) {
  throw new Error("ACCESS_TOKEN_SECRET is missing");
}

export function signAccessToken({ userId, sessionId }) {
  return jwt.sign({ userId, sessionId }, secret, {
    expiresIn: expiresIn,
  });
}

export function validateAccessToken(token) {
  const decoded = jwt.verify(token, secret);

  return {
    userId: decoded.userId,
    sessionId: decoded.sessionId,
  };
}
