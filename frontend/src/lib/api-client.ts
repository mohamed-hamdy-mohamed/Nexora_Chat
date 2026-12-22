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
