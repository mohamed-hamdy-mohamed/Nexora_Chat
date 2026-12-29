import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import {
  getErrorMessage,
  isUnauthorized,
  readAxiosError,
  readFieldErrors,
} from "@/lib/api-error";

const fallbackMessage = "Something went wrong.";
const duplicateEmailMessage =
  "An account with this email already exists. Please log in instead.";
const invalidCredentialsMessage =
  "Invalid email or password. Please sign up if you don't have an account yet.";
const networkMessage =
  "Unable to reach Nexora. Check your connection and try again.";

export function applyAuthFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
  isLogin = false,
): string | null {
  const failure = readAxiosError(error);
  if (isLogin && isUnauthorized(error)) {
    return invalidCredentialsMessage;
  }

  const fieldErrors = readFieldErrors(error);
  if (
    failure.type === "response" &&
    failure.status === 409 &&
    fieldErrors.email
  ) {
    fieldErrors.email = duplicateEmailMessage;
  }

  const known = new Set<string>(fields);
  let unmatched: string | null = null;
  let matched = false;

  for (const [field, message] of Object.entries(fieldErrors)) {
    if (!known.has(field)) {
      unmatched ??= message;
      continue;
    }

    setError(
      field as FieldPath<T>,
      { type: "server", message },
      { shouldFocus: !matched },
    );
    matched = true;
  }

  if (unmatched) {
    return unmatched;
  }
  if (matched) {
    return null;
  }
  if (failure.type === "network") {
    return networkMessage;
  }
  if (
    failure.type === "response" &&
    (failure.status === 400 || failure.status === 429)
  ) {
    return getErrorMessage(error);
  }
  return fallbackMessage;
}
