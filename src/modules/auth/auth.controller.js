import authService from "./auth.service.js";
import { successResponse } from "../../utils/responseHelpers.js";
import {
  clearCookie,
  REFRESH_COOKIE_NAME,
  setCookie,
} from "../../utils/cookies.js";
import authConfig from "../../config/auth.config.js";
import { ValidationError } from "../../errors/validation.error.js";
import { rotateRefreshToken } from "./session.service.js";

const setRefreshToken = (res, token) => {
  const expiresAt = new Date(
    Date.now() + authConfig.SESSION_ABSOLUTE_EXPIRY_MS,
  );
  setCookie(res, token, expiresAt);
};

const registerUser = async (req, res) => {
  const data = { ...req.validated.body, ...req.uploads };
  const { result, message } = await authService.register(data);

  return successResponse(res, 201, { result }, message);
};

const loginUser = async (req, res) => {
  const ipHash = req.ip;
  const userAgent = req.get("User-Agent");
  const { email, password } = req.validated.body;

  const { message, ...result } = await authService.login({
    ipHash,
    userAgent,
    data: { email, password },
  });

  if ("refreshToken" in result) {
    const { refreshToken, ...publicResult } = result;
    setRefreshToken(res, refreshToken);
    return successResponse(res, 200, publicResult, message);
  }

  return successResponse(res, 200, result, message);
};

const rotateTokens = async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new ValidationError("Refresh token is missing");
  }
  const { accessToken, refreshToken } = await rotateRefreshToken(token);

  setRefreshToken(res, refreshToken);

  return successResponse(
    res,
    200,
    { accessToken },
    "Tokens rotated successfully",
  );
};

const logoutUser = async (req, res) => {
  await authService.logout(req.user.sessionId);
  clearCookie(res);

  return successResponse(res, 200, {}, "Logged out successfully");
};

const getCurrentUser = async (req, res) => {
  const result = await authService.getCurrentUser(req.user.userId);

  return successResponse(
    res,
    200,
    result,
    "Current user retrieved successfully",
  );
};

export default {
  registerUser,
  loginUser,
  rotateTokens,
  logoutUser,
  getCurrentUser,
};
