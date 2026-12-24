import { Response, CookieOptions } from "express";
import { env } from "../config/env.js";

const REFRESH_PATH = "/api/auth";

export const base: CookieOptions = {
  sameSite: "lax",
  httpOnly: true,
  secure: env.isProd,
};

// Set Auth Cookies
export const setAuthCookies = (
  res: Response,
  token: { accessToken: string; refreshToken: string },
  options: { remember: boolean },
) => {
  res.cookie("accessToken", token.accessToken, {
    ...base,
    maxAge: env.ACCESS_TTL_SEC * 1000,
  });
  res.cookie("refreshToken", token.refreshToken, {
    ...base,
    path: REFRESH_PATH,
    ...(options.remember && {
      maxAge: env.REFRESH_TTL_SEC * 1000,
    }),
  });
};

// Clear Auth Cookies
export const clearAuthCookies = (res: Response) => {
  res.clearCookie("accessToken", base);
  res.clearCookie("refreshToken", { ...base, path: REFRESH_PATH });
};
