import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import crypto from "crypto";

export type AccessPayload = { sub: string };
export type RefreshPayload = { sub: string; sid: string };

// Sign Access Token
export const signAccessToken = (userId: string) =>
  jwt.sign({ sub: userId }, env.ACCESS_SECRET, {
    expiresIn: env.ACCESS_TTL_SEC,
    algorithm: "HS256",
  });

// Sign Refresh Token
export const signRefreshToken = (userId: string, sessionId: string) =>
  jwt.sign({ sub: userId, sid: sessionId }, env.REFRESH_SECRET, {
    expiresIn: env.REFRESH_TTL_SEC,
    algorithm: "HS256",
    jwtid: crypto.randomUUID(),
  });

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
