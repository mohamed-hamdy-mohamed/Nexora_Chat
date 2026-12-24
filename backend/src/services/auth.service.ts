import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import { IUser, PublicUser } from "../types/user.js";
import HttpError from "../utils/httpError.js";
import {
  createSession,
  revokeAllSessions,
  revokeOtherSessions,
} from "./session.service.js";
import { Meta } from "../types/session.js";
import { HydratedDocument } from "mongoose";
import PasswordReset from "../models/password-reset.modal.js";
import crypto from "crypto";
import { hashToken } from "../utils/token.js";
import {
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
} from "./email.service.js";
import { env } from "../config/env.js";
import { sendVerification } from "./verification.service.js";

const BCRYPT_SALT = 12;

const DUMMY_HASHED = bcrypt.hashSync("not-a-real-hash-password", BCRYPT_SALT);

const toPublicUser = (user: HydratedDocument<IUser>): PublicUser => ({
  id: user.id.toString(),
  username: user.username,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
});

// Exists Email
const emailTaken = () => {
  return new HttpError(409, "E-Mail exists already.", {
    email: ["E-Mail exists already."],
  });
};

// Create User (Register)
export const register = async (
  username: string,
  email: string,
  password: string,
) => {
  if (await User.exists({ email })) {
    throw emailTaken();
  }
  const hashPassword = await bcrypt.hash(password, BCRYPT_SALT);
  try {
    const newUser = await User.create({
      username: username,
      email: email,
      password: hashPassword,
      emailVerified: !env.REQUIRE_EMAIL_VERIFICATION,
    });
    if (env.REQUIRE_EMAIL_VERIFICATION) {
      void sendVerification(newUser).catch((e) =>
        console.error("Verification email failed:", e.message),
      );
    }
    return toPublicUser(newUser);
  } catch (error: any) {
    if (error.code === 11000) {
      if (error.keyPattern?.email) throw emailTaken();
      throw new HttpError(409, "Username exists already.", {
        username: ["Username exists already."],
      });
    }
    throw error;
  }
};

// Authenticated User
export const authenticate = async (
  email: string,
  password: string,
  meta: Meta,
  rememberMe = true,
) => {
  const user = await User.findOne({ email }).select("+password");
  const passwordOk = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASHED,
  );
  if (!user || !passwordOk) {
    throw new HttpError(401, "Invalid email or password.");
  }
  if (!user.emailVerified) {
    throw new HttpError(
      403,
      "Please verify your email first",
      undefined,
      "EMAIL_NOT_VERIFIED",
    );
  }
  const tokens = await createSession(user.id, meta, rememberMe);

  return {
    tokens,
    user: toPublicUser(user),
  };
};

// Current User

export const getMe = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, "Unauthorized");
  return toPublicUser(user);
};

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
export const logMailError = (error: Error) =>
  console.error("Email failed:", error.message);

// Request For Reset Password
export const requestResetPassword = async (email: string) => {
  const user = await User.findOne({ email }).select("username email");
  if (!user) return;

  await PasswordReset.deleteMany({ userId: user._id });

  const token = crypto.randomBytes(32).toString("hex");
  await PasswordReset.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiredAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  await sendPasswordResetEmail(
    user,
    `${env.CLIENT_URL}/reset-password?token=${token}`,
  );
};

//  Reset Password
export const resetPasswordWithToken = async (
  token: string,
  password: string,
) => {
  // findOneAndDelete makes the link single-use, even if two requests arrive together

  const reset = await PasswordReset.findOneAndDelete({
    tokenHash: hashToken(token),
    expiredAt: { $gt: new Date() },
  });
  if (!reset)
    throw new HttpError(400, "This reset link is invalid or has expired.");

  const hashPassword = await bcrypt.hash(password, BCRYPT_SALT);

  const user = await User.findByIdAndUpdate(reset.userId, {
    password: hashPassword,
  });

  await PasswordReset.deleteMany({ userId: reset.userId });
  await revokeAllSessions(reset.userId.toString());
  if (user) void sendPasswordChangedEmail(user).catch(logMailError);
};

//  Change Password
export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
  keepSessionId?: string,
) => {
  const user = await User.findById(userId).select("+password");

  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Current password is incorrect.");
  }

  if (currentPassword === newPassword) {
    throw new HttpError(400, "Choose a different password.");
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_SALT);
  await user.save();
  await revokeOtherSessions(userId, keepSessionId);
  void sendPasswordChangedEmail(user).catch(logMailError);
};
