import type { AxiosRequestConfig } from "axios";
import {
  apiClient,
  refreshSession as refreshClientSession,
} from "@/lib/api-client";
import { isUnauthorized } from "@/lib/api-error";
import type {
  AuthUser,
  ChangePasswordRequest,
  ForgetPasswordRequest,
  LoginRequest,
  ResendVerificationRequest,
  ResetPasswordRequest,
  SignupRequest,
  SignupResponse,
  UserRole,
  VerifyEmailRequest,
} from "../types";

const userRoles = new Set<UserRole>(["admin", "user"]);

function readAuthUser(data: unknown): AuthUser {
  if (typeof data !== "object" || data === null || !("user" in data)) {
    throw new Error("Missing user");
  }

  const { user } = data;
  if (typeof user !== "object" || user === null) {
    throw new Error("Missing user");
  }

  const record = user as Record<string, unknown>;
  const { id, username, email, role, avatarUrl } = record;

  if (
    typeof id !== "string" ||
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof role !== "string" ||
    (typeof avatarUrl !== "string" &&
      typeof avatarUrl !== "undefined" &&
      avatarUrl !== null) ||
    !userRoles.has(role as UserRole)
  ) {
    throw new Error("Missing user");
  }

  return {
    id,
    username,
    email,
    role: role as UserRole,
    avatarUrl:
      typeof avatarUrl === "string" && avatarUrl.trim() ? avatarUrl : null,
  };
}

async function authRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.request<T>(config);
  return data;
}

export function signup(input: SignupRequest): Promise<SignupResponse> {
  return authRequest({
    method: "post",
    url: "/auth/signup",
    data: input,
  });
}

export async function login(input: LoginRequest): Promise<AuthUser> {
  const data = await authRequest<unknown>({
    method: "post",
    url: "/auth/login",
    data: input,
  });
  return readAuthUser(data);
}

export async function getMe(signal?: AbortSignal): Promise<AuthUser> {
  const data = await authRequest<unknown>({
    method: "get",
    url: "/auth/me",
    signal,
  });
  return readAuthUser(data);
}

export function refreshSession(signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(
      signal.reason instanceof Error
        ? signal.reason
        : new DOMException("The operation was aborted.", "AbortError"),
    );
  }

  return refreshClientSession();
}

export function logout(): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/logout",
  });
}

export function logoutAll(): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/logout-all",
  });
}

/**
 * Cookies are httpOnly, so a reload has no in-memory token.
 * `GET /auth/me` is the session check. A 401 is refreshed once by the api
 * client and the original request is retried there — calling refresh again
 * here would reuse the rotated refresh token.
 */
export async function restoreSession(
  signal?: AbortSignal,
): Promise<AuthUser | null> {
  try {
    return await getMe(signal);
  } catch (error) {
    if (isUnauthorized(error)) {
      return null;
    }

    throw error;
  }
}

export function forgetPassword(input: ForgetPasswordRequest): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/forgetPassword",
    data: input,
  });
}

export function resetPassword(input: ResetPasswordRequest): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/resetPassword",
    data: input,
  });
}

export function verifyEmail(input: VerifyEmailRequest): Promise<unknown> {
  return authRequest({
    method: "post",
    url: "/auth/verify-email",
    data: input,
  });
}

export function resendVerification(
  input: ResendVerificationRequest,
): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/resend-verification",
    data: input,
  });
}

export function changePassword(input: ChangePasswordRequest): Promise<void> {
  return authRequest({
    method: "post",
    url: "/auth/changePassword",
    data: input,
  });
}
