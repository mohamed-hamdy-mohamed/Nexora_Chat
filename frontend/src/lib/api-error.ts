import axios from "axios";

export type AxiosErrorResult =
  | { type: "unexpected" }
  | { type: "network" }
  | { type: "response"; status: number; data: unknown };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isRequestCancelled(error: unknown): boolean {
  if (axios.isCancel(error)) {
    return true;
  }

  return error instanceof DOMException && error.name === "AbortError";
}

export function readAxiosError(error: unknown): AxiosErrorResult {
  if (!axios.isAxiosError(error)) {
    return { type: "unexpected" };
  }

  if (!error.response) {
    return { type: "network" };
  }

  return {
    type: "response",
    status: error.response.status,
    data: error.response.data,
  };
}

function firstMessage(messages: unknown): string | null {
  if (!Array.isArray(messages)) {
    return null;
  }

  const message = messages.find(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );

  return message ? message.trim() : null;
}

export function readValidationFieldMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }

  const fieldErrors: Record<string, string> = {};

  for (const [field, messages] of Object.entries(value)) {
    const message = firstMessage(messages);

    if (message) {
      fieldErrors[field] = message;
    }
  }

  return fieldErrors;
}

export function readFirstValidationMessage(value: unknown): string | null {
  for (const message of Object.values(readValidationFieldMap(value))) {
    return message;
  }

  return null;
}

const fallbackMessage = "Something went wrong.";

export function getErrorMessage(error: unknown) {
  if (error instanceof Error && !axios.isAxiosError(error)) {
    const message = error.message.trim();
    if (message) return message;
  }

  const failure = readAxiosError(error);
  if (failure.type !== "response" || !isRecord(failure.data)) {
    return fallbackMessage;
  }
  const { message, errors } = failure.data;
  if (typeof message === "string" && message.trim()) {
    return message.trim();
  }
  return readFirstValidationMessage(errors) ?? fallbackMessage;
}

export function isNotFound(error: unknown) {
  const failure = readAxiosError(error);
  return failure.type === "response" && failure.status === 404;
}

export function isUnauthorized(error: unknown) {
  const failure = readAxiosError(error);
  return failure.type === "response" && failure.status === 401;
}

export function readFieldErrors(error: unknown): Record<string, string> {
  const failure = readAxiosError(error);
  if (failure.type !== "response" || !isRecord(failure.data)) {
    return {};
  }

  const fieldErrors: Record<string, string> = {};
  for (const value of Object.values(failure.data)) {
    Object.assign(fieldErrors, readValidationFieldMap(value));
  }
  return fieldErrors;
}
