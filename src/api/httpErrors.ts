import { isAxiosError } from "axios";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function own(value: unknown, key: string): unknown {
  return record(value) && Object.hasOwn(value, key) ? value[key] : undefined;
}

/** Structural status for response-only domain checks. Never parses strings into statuses. */
export function getResponseStatus(error: unknown): number | undefined {
  const status = own(own(error, "response"), "status");
  return typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599
    ? status : undefined;
}

export function getHttpStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? getResponseStatus(error) : undefined;
}

export type HttpErrorKind = "cancelled" | "timeout" | "network" | "http" | "transport" | "other";

export function getHttpErrorKind(error: unknown): HttpErrorKind {
  if (!isAxiosError(error)) return "other";
  if (error.code === "ERR_CANCELED") return "cancelled";
  if (getHttpStatus(error) !== undefined) return "http";
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "timeout";
  return error.code === "ERR_NETWORK" ? "network" : "transport";
}

/** Display only bounded plain-text messages, not HTML or obvious debug dumps. */
export function safeErrorText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const message = value.trim();
  if (!message || message.length > 500 ||
      /<[^>]*>|SQLSTATE|stack trace|PDOException|Illuminate\\|Symfony\\/i.test(message) ||
      Array.from(message).some(char => char.charCodeAt(0) < 32 && !["\n", "\r", "\t"].includes(char))) {
    return undefined;
  }
  return message;
}

function responseBody(error: unknown): unknown {
  return isAxiosError(error) ? own(own(error, "response"), "data") : undefined;
}

export function getValidationMessages(error: unknown): string[] {
  if (getHttpStatus(error) !== 422) return [];
  const data = responseBody(error);
  if (!record(data) || ["exception", "trace", "file", "line"].some(key => Object.hasOwn(data, key))) return [];
  const fields = own(data, "errors");
  if (!record(fields)) return [];
  const messages: string[] = [];
  for (const [key, values] of Object.entries(fields)) {
    if (["__proto__", "constructor", "prototype"].includes(key) || !Array.isArray(values)) continue;
    for (const value of values) {
      const message = safeErrorText(value);
      if (message) messages.push(message);
    }
  }
  return messages;
}

/** Do not display arbitrary response bodies, server failures, or debug envelopes. */
export function getClientResponseMessage(error: unknown): string | undefined {
  const status = getHttpStatus(error);
  if (status === undefined || ![400, 404, 409, 410, 413, 415, 422].includes(status)) return undefined;
  const data = responseBody(error);
  if (!record(data) || ["exception", "trace", "file", "line"].some(key => Object.hasOwn(data, key))) {
    return undefined;
  }
  return safeErrorText(own(data, "message"));
}

/** Only an actual Laravel validation response can reject a fresh order safely. */
export function getCheckoutFailureStatus(error: unknown): number | undefined {
  if (getHttpErrorKind(error) === "cancelled") return undefined;
  const status = getHttpStatus(error);
  return status === 422 && getValidationMessages(error).length === 0 ? undefined : status;
}
