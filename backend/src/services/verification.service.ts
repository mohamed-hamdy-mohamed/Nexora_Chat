import { randomBytes } from "node:crypto";

import { sendVerificationEmail, sendWelcomeEmail } from "./email.service.js";
import { EmailVerification } from "../models/emailVerification.modal.js";
import { hashToken } from "../utils/token.js";
import HttpError from "../utils/httpError.js";
import User from "../models/user.model.js";
import { Types } from "mongoose";

const TTL_MS = 24 * 60 * 60 * 1000;

export const sendVerification = async (user: {
  _id: Types.ObjectId;
  email: string;
  username: string;
}) => {
  const token = randomBytes(32).toString("hex");
  await EmailVerification.deleteMany({ userId: user._id });
  await EmailVerification.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + TTL_MS),
  });
  await sendVerificationEmail({
    to: user.email,
    username: user.username,
    token,
  });
};

export const verifyEmailWithToken = async (token: string) => {
  const row = await EmailVerification.findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!row) throw new HttpError(400, "This link is invalid or expired");

  const user = await User.findByIdAndUpdate(
    row.userId,
    { $set: { emailVerified: true } },
    { new: true },
  );
  await EmailVerification.deleteMany({ userId: row.userId });
  if (user)
    void sendWelcomeEmail(user).catch((e) =>
      console.error("Welcome email failed:", e.message),
    );
};

export const resendVerification = async (email: string) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.emailVerified) return;
  await sendVerification(user);
};
