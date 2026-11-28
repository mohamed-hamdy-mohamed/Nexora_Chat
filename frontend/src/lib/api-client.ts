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
];

let refreshPromise: Promise<void> | null = null;
let onSessionExpired: (() => void) | undefined;

export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

// Single-flight: concurrent callers share ONE refresh request.
export function refreshSession(): Promise<void> {
  refreshPromise ??= apiClient
    .post("/auth/refresh")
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
    } catch {
      onSessionExpired?.();
      throw error;
    }
    return apiClient(config);
  },
);
