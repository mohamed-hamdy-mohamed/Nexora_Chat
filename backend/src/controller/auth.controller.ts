import { Request, Response, NextFunction } from "express";
import { authenticate, getMe, register } from "../services/auth.service.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";
import HttpError from "../utils/httpError.js";
import {
  revokeAllSessions,
  revokeSession,
  rotateSession,
} from "../services/session.service.js";
import { signSocketToken } from "../utils/token.js";

const getMeta = (req: Request) => ({
  userAgent: req.get("user-agent"),
  ip: req.ip,
});

// SignUp User
export const signup = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { username, email, password } = req.body;

  try {
    const user = await register(username, email, password);
    res.status(201).json({ message: "User created successfully.", user });
  } catch (error) {
    next(error);
  }
};

// Login User
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    const { user, tokens } = await authenticate(email, password, getMeta(req));
    setAuthCookies(res, tokens);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      console.warn("[auth] refresh rejected:", "no_cookie", { sid: undefined });
      throw new HttpError(401, "Unauthorized");
    }
    const tokens = await rotateSession(token, getMeta(req));
    setAuthCookies(res, tokens);
    res.status(204).end();
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
};

// Get Current User
export const me = async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user!.id;
  try {
    const user = await getMe(userId);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/socket-token
export const socketToken = (req: Request, res: Response) => {
  const userId = req.user!.id;
  res.status(200).json({ token: signSocketToken(userId) });
};

// Logout
export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) await revokeSession(token);
    clearAuthCookies(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Logout All Devices
export const logoutAll = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user!.id;
  try {
    await revokeAllSessions(userId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// ForgetPassword
export const forgetPassword = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.status(201).json();
};

// Reset Password
export const resetPassword = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.status(201).json();
};
