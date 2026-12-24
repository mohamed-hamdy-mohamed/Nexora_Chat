import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import crypto from "crypto";

export type AccessPayload = { sub: string };
export type RefreshPayload = { sub: string; sid: string };

// Short-lived token used only to open the WebSocket (cookies don't reach it cross-site).
export const signSocketToken = (userId: string) =>
  jwt.sign({ sub: userId }, env.SOCKET_SECRET, {
    expiresIn: 60,
    algorithm: "HS256",
  }) as string;

export const verifySocketToken = (token: string) =>
  jwt.verify(token, env.SOCKET_SECRET, { algorithms: ["HS256"] }) as {
    sub: string;
  };

// Sign Access Token
export const signAccessToken = (userId: string) =>
  jwt.sign({ sub: userId }, env.ACCESS_SECRET, {
    expiresIn: env.ACCESS_TTL_SEC,
    algorithm: "HS256",
  });

// Sign Refresh Token
export const signRefreshToken = (
  userId: string,
  sessionId: string,
  ttl: number,
) =>
  jwt.sign({ sub: userId, sid: sessionId }, env.REFRESH_SECRET, {
    expiresIn: ttl,
    algorithm: "HS256",
    jwtid: crypto.randomUUID(),
  });

// Re-mint the refresh token for one rotation. The same previous token and
// issue time always yield the same JWT, so a concurrent refresh can replay
// it. The raw token is never stored; only its hash is.
export const signRotatedRefreshToken = (
  userId: string,
  sessionId: string,
  previousTokenHash: string,
  issuedAt: Date,
  ttl: number,
) => {
  const iat = Math.floor(issuedAt.getTime() / 1000);
  const jwtid = crypto
    .createHash("sha256")
    .update(`${previousTokenHash}:${iat}`)
    .digest("hex");

  return jwt.sign({ sub: userId, sid: sessionId, iat }, env.REFRESH_SECRET, {
    expiresIn: ttl,
    algorithm: "HS256",
    jwtid,
  });
};

// Verify Access Token
export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.ACCESS_SECRET, {
    algorithms: ["HS256"],
  }) as AccessPayload;

// Verify Refresh Token
export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, env.REFRESH_SECRET, {
    algorithms: ["HS256"],
  }) as RefreshPayload;

//   Hash Token
export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
