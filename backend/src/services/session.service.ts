import { Types } from "mongoose";
import jwt from "jsonwebtoken";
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

const invalidSession = () => new HttpError(401, "Invalid session");

const refreshExpiry = () => new Date(Date.now() + env.REFRESH_TTL_SEC * 1000);

const sidFromToken = (token: string) => {
  const decoded = jwt.decode(token);
  if (
    decoded &&
    typeof decoded === "object" &&
    typeof decoded.sid === "string"
  ) {
    return decoded.sid;
  }
  return undefined;
};

function rejectRefresh(
  reason:
    | "invalid_token"
    | "expired"
    | "session_not_found"
    | "revoked"
    | "reuse",
  sid?: string,
): never {
  console.warn("[auth] refresh rejected:", reason, { sid });
  throw invalidSession();
}

// Rotate Session
export const rotateSession = async (oldToken: string, meta: Meta) => {
  let payload;

  try {
    payload = verifyRefreshToken(oldToken);
  } catch (error) {
    const sid = sidFromToken(oldToken);
    const expired =
      error instanceof Error && error.name === "TokenExpiredError";
    rejectRefresh(expired ? "expired" : "invalid_token", sid);
  }

  const previousHash = hashToken(oldToken);
  const issuedAt = new Date();
  const refreshToken = signRotatedRefreshToken(
    payload.sub,
    payload.sid,
    previousHash,
    issuedAt,
  );

  // First presentation of the current token: record that it was used so a
  // later previous-token replay is treated as reuse, not a lost response.
  await Session.updateOne(
    {
      _id: payload.sid,
      refreshTokenHash: previousHash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
      currentTokenUsedAt: { $exists: false },
    },
    { $set: { currentTokenUsedAt: new Date() } },
  );

  const rotated = await Session.findOneAndUpdate(
    {
      _id: payload.sid,
      refreshTokenHash: previousHash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        ...meta,
        refreshTokenHash: hashToken(refreshToken),
        previousRefreshTokenHash: previousHash,
        rotatedAt: issuedAt,
        expiresAt: refreshExpiry(),
      },
      $unset: { currentTokenUsedAt: 1 },
    },
  );

  if (rotated) {
    return {
      accessToken: signAccessToken(payload.sub),
      refreshToken,
    };
  }

  const session = await Session.findById(payload.sid);
  if (!session) rejectRefresh("session_not_found", payload.sid);
  if (session.revokedAt) rejectRefresh("revoked", payload.sid);
  if (session.expiresAt.getTime() <= Date.now()) {
    rejectRefresh("expired", payload.sid);
  }

  const rotatedAt = session.rotatedAt;
  const previousPresented = session.previousRefreshTokenHash === previousHash;
  const currentUnused = !session.currentTokenUsedAt;

  // Lost response or overlapping tab: previous token, current never presented.
  // Re-mint the same token the missed rotation issued, however long ago.
  if (previousPresented && currentUnused && rotatedAt instanceof Date) {
    const replay = signRotatedRefreshToken(
      payload.sub,
      payload.sid,
      previousHash,
      rotatedAt,
    );

    if (hashToken(replay) === session.refreshTokenHash) {
      return {
        accessToken: signAccessToken(payload.sub),
        refreshToken: replay,
      };
    }

    rejectRefresh("invalid_token", payload.sid);
  }

  await Session.updateOne(
    { _id: payload.sid, revokedAt: { $exists: false } },
    { revokedAt: new Date() },
  );
  rejectRefresh("reuse", payload.sid);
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

export const revokeOtherSessions = (userId: string, keepSessionId?: string) =>
  Session.updateMany(
    {
      userId,
      revokedAt: { $exists: false },
      ...(keepSessionId ? { _id: { $ne: keepSessionId } } : {}),
    },
    { revokedAt: new Date() },
  );
