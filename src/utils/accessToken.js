import jwt from "jsonwebtoken";
import authConfig from "../config/auth.config.js";

const secret = process.env.ACCESS_TOKEN_SECRET || "";
const expiresIn = authConfig.ACCESS_TOKEN_EXPIRY;

if (!secret) {
  throw new Error("ACCESS_TOKEN_SECRET is missing");
}

export function signAccessToken({ userId, sessionId, orgId, role }) {
  return jwt.sign({ userId, sessionId, orgId, role }, secret, {
    expiresIn: expiresIn,
  });
}

export function validateAccessToken(token) {
  const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

  return {
    userId: decoded.userId,
    sessionId: decoded.sessionId,
    orgId: decoded.orgId,
    role: decoded.role,
  };
}
