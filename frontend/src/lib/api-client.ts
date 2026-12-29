import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const defaultApiBaseUrl = "http://localhost:5000/api";

const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();

const baseURL = configuredApiBaseUrl
  ? configuredApiBaseUrl.endsWith("/")
    ? configuredApiBaseUrl.slice(0, -1)
    : configuredApiBaseUrl
  : defaultApiBaseUrl;

export const apiClient = axios.create({
  baseURL,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

const NO_REFRESH_URLS = [
  "/auth/login",
  "/auth/signup",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgetPassword",
  "/auth/resetPassword",
  "/auth/verify-email",
  "/auth/resend-verification",
];

let refreshPromise: Promise<void> | null = null;
let onSessionExpired: (() => void) | undefined;

const REFRESH_TIMEOUT_MS = 45_000;
const REFRESH_RETRY_DELAYS_MS = [2_000, 6_000, 12_000];

export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

export function isRefreshInFlight(): boolean {
  return refreshPromise !== null;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isRetryableRefreshError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  if (!error.response) {
    return true;
  }

  const status = error.response.status;
  return status === 502 || status === 503 || status === 504;
}

function readRefreshStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

function readRetryAfterSeconds(error: AxiosError): number | undefined {
  const headers = error.response?.headers;
  if (!headers) return undefined;

  const raw =
    typeof headers.get === "function"
      ? headers.get("retry-after")
      : headers["retry-after"];
  if (raw == null || raw === "") return undefined;

  const value = Array.isArray(raw) ? raw[0] : raw;
  const asString = String(value).trim();
  if (!asString) return undefined;

  if (/^\d+$/.test(asString)) {
    return Number(asString);
  }

  const dateMs = Date.parse(asString);
  if (Number.isNaN(dateMs)) return undefined;
  return Math.max(0, Math.ceil((dateMs - Date.now()) / 1000));
}

function retryAfterSuffix(seconds: number): string {
  if (seconds > 90) {
    const minutes = Math.max(1, Math.ceil(seconds / 60));
    return minutes === 1
      ? "Try again in 1 minute"
      : `Try again in ${minutes} minutes`;
  }

  return seconds === 1
    ? "Try again in 1 second"
    : `Try again in ${seconds} seconds`;
}

function appendRetryAfterMessage(error: AxiosError): void {
  const seconds = readRetryAfterSeconds(error);
  if (seconds === undefined) return;

  const data = error.response?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return;

  const record = data as Record<string, unknown>;
  if (typeof record.message !== "string" || !record.message.trim()) return;

  record.message = `${record.message.trim()} ${retryAfterSuffix(seconds)}`;
}

async function postRefreshWithRetry(): Promise<void> {
  let attempt = 0;

  for (;;) {
    try {
      await apiClient.post("/auth/refresh", undefined, {
        timeout: REFRESH_TIMEOUT_MS,
      });
      return;
    } catch (error) {
      const delay = REFRESH_RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isRetryableRefreshError(error)) {
        throw error;
      }

      attempt += 1;
      await wait(delay);
    }
  }
}

// Single-flight: concurrent callers share ONE refresh request.
export function refreshSession(): Promise<void> {
  refreshPromise ??= postRefreshWithRetry()
    .then(() => undefined)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // A rejected password or reset link is a 400. Never refresh or sign out.
    if (error.response?.status === 400) throw error;

    // Rate limits must never refresh or sign out.
    if (error.response?.status === 429) {
      appendRetryAfterMessage(error);
      throw error;
    }

    const config = error.config as RetriableConfig | undefined;
    const shouldRefresh =
      error.response?.status === 401 &&
      config &&
      !config._retry &&
      !NO_REFRESH_URLS.some((url) => config.url?.startsWith(url));
    if (!shouldRefresh) throw error;

    config._retry = true;
    try {
      await refreshSession();
    } catch (refreshError) {
      const status = readRefreshStatus(refreshError);
      if (status === 401 || status === 403) {
        console.warn(status);
        onSessionExpired?.();
        throw error;
      }
      throw refreshError;
    }
    return apiClient(config);
  },
);
