import { Request, Response, NextFunction } from "express";
import {
  authenticate,
  changePassword,
  getMe,
  logMailError,
  register,
  requestResetPassword,
  resetPasswordWithToken,
} from "../services/auth.service.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";
import HttpError from "../utils/httpError.js";
import {
  revokeAllSessions,
  revokeSession,
  rotateSession,
} from "../services/session.service.js";
import { signSocketToken, verifyRefreshToken } from "../utils/token.js";
import { sendWelcomeEmail } from "../services/email.service.js";
import { env } from "../config/env.js";
import {
  resendVerification,
  verifyEmailWithToken,
} from "../services/verification.service.js";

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

    if (!env.REQUIRE_EMAIL_VERIFICATION) {
      void sendWelcomeEmail(user).catch(logMailError);
    }

    res.status(201).json({
      message: "User created successfully.",
      user,
      emailVerificationRequired: env.REQUIRE_EMAIL_VERIFICATION,
    });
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
    const { email, password, remember } = req.body;

    const { user, tokens } = await authenticate(
      email,
      password,
      getMeta(req),
      remember ?? true,
    );
    setAuthCookies(res, tokens, { remember: remember ?? true });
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
    setAuthCookies(res, tokens, { remember: tokens.remember });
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
    clearAuthCookies(res);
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
  const email = req.body.email;

  void requestResetPassword(email).catch(logMailError);
  res.status(200).json({
    message: "If an account exists for this email, a reset link is on its way.",
  });
};

// Reset Password
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.body.token;
  const password = req.body.password;

  try {
    await resetPasswordWithToken(token, password);
    clearAuthCookies(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Update Password
export const updatePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let keepSessionId: string | undefined;
  const userId = req.user!.id as string;
  const currentPassword = req.body.currentPassword;
  const newPassword = req.body.newPassword;
  const token = req.cookies.refreshToken;

  try {
    keepSessionId = await verifyRefreshToken(token).sid;
  } catch (error) {}

  try {
    await changePassword(userId, currentPassword, newPassword, keepSessionId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Verify Email
export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.body.token;

  try {
    await verifyEmailWithToken(token);
    res.json({ message: "Email verified" });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const email = req.body.email;
  try {
    await resendVerification(email);
    res.json({
      message: "If the account exists and is not verified, a new link was sent",
    });
  } catch (error) {
    next(error);
  }
};
