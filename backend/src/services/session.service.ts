import { Types } from "mongoose";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  signRotatedRefreshToken,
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

// Overlapping refreshes from other tabs present the token that just rotated.
// Accept that token only inside this window. Later reuse still revokes every
// session for the user.
const REFRESH_REUSE_GRACE_MS = 10_000;

const invalidSession = () => new HttpError(401, "Invalid session");

// Rotate Session
export const rotateSession = async (oldToken: string, meta: Meta) => {
  let payload;

  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    throw invalidSession();
  }

  const previousHash = hashToken(oldToken);
  const issuedAt = new Date();
  const refreshToken = signRotatedRefreshToken(
    payload.sub,
    payload.sid,
    previousHash,
    issuedAt,
  );

  const rotated = await Session.findOneAndUpdate(
    {
      _id: payload.sid,
      refreshTokenHash: previousHash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    {
      ...meta,
      refreshTokenHash: hashToken(refreshToken),
      previousRefreshTokenHash: previousHash,
      rotatedAt: issuedAt,
    },
  );

  if (rotated) {
    return {
      accessToken: signAccessToken(payload.sub),
      refreshToken,
    };
  }

  const session = await Session.findById(payload.sid);
  const rotatedAt = session?.rotatedAt;
  const staleConcurrentRefresh =
    session?.previousRefreshTokenHash === previousHash &&
    rotatedAt instanceof Date &&
    Date.now() - rotatedAt.getTime() <= REFRESH_REUSE_GRACE_MS;

  // Another request already rotated this token. Replay that result instead
  // of treating the overlap as theft.
  if (staleConcurrentRefresh && session && rotatedAt instanceof Date) {
    const replay = signRotatedRefreshToken(
      payload.sub,
      payload.sid,
      previousHash,
      rotatedAt,
    );
    const usable =
      !session.revokedAt && session.expiresAt.getTime() > Date.now();

    if (usable && hashToken(replay) === session.refreshTokenHash) {
      return {
        accessToken: signAccessToken(payload.sub),
        refreshToken: replay,
      };
    }

    throw invalidSession();
  }

  await revokeAllSessions(payload.sub);
  throw invalidSession();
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
