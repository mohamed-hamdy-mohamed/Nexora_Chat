import { Types } from "mongoose";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";
import Session from "../models/session.model.js";
import { env } from "../config/env.js";
import HttpError from "../utils/httpError.js";
import { Meta } from "../types/session.js";

// Create Session
export const createSession = async (userId: string, meta: Meta) => {
  const sessionId = new Types.ObjectId();
  const refreshToken = signRefreshToken(userId, sessionId.toString());

  await Session.create({
    _id: sessionId,
    userId,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TTL_SEC * 1000),
    ...meta,
  });

  return { accessToken: signAccessToken(userId), refreshToken };
};

// Rotate Session
export const rotateSession = async (oldToken: string, meta: Meta) => {
  let payload;

  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    throw new HttpError(401, "Invalid session");
  }
  const newRefresh = signRefreshToken(payload.sub, payload.sid);

  const session = await Session.findOneAndUpdate(
    {
      _id: payload.sid,
      refreshTokenHash: hashToken(oldToken),
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { refreshTokenHash: hashToken(newRefresh), ...meta },
  );
  if (!session) {
    await Session.updateMany(
      { userId: payload.sub, revokedAt: { $exists: false } },
      { revokedAt: new Date() },
    );
    throw new HttpError(401, "Invalid session");
  }

  return {
    accessToken: signAccessToken(payload.sub),
    refreshToken: newRefresh,
  };
};

export const revokeSession = async (refreshToken: string) => {
  try {
    const { sid } = verifyRefreshToken(refreshToken);
    await Session.updateOne(
      { _id: sid, revokedAt: { $exists: false } },
      { revokedAt: new Date() },
    );
  } catch {}
};

export const revokeAllSessions = (userId: string) =>
  Session.updateMany(
    { userId, revokedAt: { $exists: false } },
    { revokedAt: new Date() },
  );
