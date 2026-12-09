import authService from "./auth.service.js";
import { successResponse } from "../../utils/responseHelpers.js";
import { setCookie } from "../../utils/cookies.js";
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
  const data = req.body;
  const { result, message } = await authService.register(data);

  return successResponse(res, 201, { result }, message);
};

const loginUser = async (req, res) => {
  const ipHash = req.ip;
  const userAgent = req.get("User-Agent");
  const { email, password } = req.body;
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

const verifyOtp = async (req, res) => {
  const ipHash = req.ip;
  const userAgent = req.get("User-Agent");
  const { email, otp } = req.body;
  const { accessToken, refreshToken, sessionId } = await authService.verifyOtp({
    ipHash,
    userAgent,
    email,
    otp,
  });

  setRefreshToken(res, refreshToken);

  return successResponse(
    res,
    200,
    { accessToken, sessionId },
    "Otp verified successfully",
  );
};

const rotateTokens = async (req, res) => {
  const token = req.cookies.refreshToken;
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
export default { registerUser, loginUser, verifyOtp, rotateTokens };
