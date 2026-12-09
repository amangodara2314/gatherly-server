const isProduction = process.env.NODE_ENV === "production";

const cookiesOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};

export const REFRESH_COOKIE_NAME = isProduction ? "__Host" : "refreshToken";

export function setCookie(res, token, expiresAt) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...cookiesOptions,
    expires: expiresAt,
  });
}

export function clearCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, cookiesOptions);
}
