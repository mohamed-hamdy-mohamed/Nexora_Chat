import { env } from "../config/env.js";

// STUN alone works on most home networks. TURN covers the rest (mobile data, strict networks).
const STUN_ONLY = [{ urls: "stun:stun.l.google.com:19302" }];
const CACHE_MS = 10 * 60 * 1000;

let cache: { servers: unknown[]; expiresAt: number } | null = null;

export const getIceServers = async (): Promise<unknown[]> => {
  if (cache && cache.expiresAt > Date.now()) return cache.servers;
  if (!env.ICE_SERVERS_URL) return STUN_ONLY;

  try {
    const response = await fetch(env.ICE_SERVERS_URL);
    if (!response.ok)
      throw new Error(`ICE provider answered ${response.status}`);

    const body = (await response.json()) as
      | unknown[]
      | { iceServers?: unknown[] };
    const servers = Array.isArray(body) ? body : body.iceServers;

    if (!Array.isArray(servers) || servers.length === 0)
      throw new Error("Unexpected ICE response");

    cache = { servers, expiresAt: Date.now() + CACHE_MS };
    return servers;
  } catch (error: any) {
    console.error("Could not load TURN servers:", error.message);
    return STUN_ONLY; // calls still work on easy networks
  }
};
