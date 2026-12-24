import { isAxiosError } from "axios";
import { AccountValidationError } from "../utils/accountValidation";
import { MoneyValidationError } from "../utils/money";
import { CatalogValidationError } from "../features/catalog/validation";

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data: unknown = error.response?.data;
    const message: unknown = typeof data === "string" ? data : error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

// Prefer Laravel field validation errors in catalog forms.
export function getApiValidationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof MoneyValidationError || error instanceof CatalogValidationError) return error.message;
  if (isAxiosError(error)) {
    const errors: unknown = error.response?.data?.errors;
    if (errors && typeof errors === "object") {
      for (const messages of Object.values(errors)) {
        if (Array.isArray(messages)) {
          const first = messages.find((message: unknown) => typeof message === "string" && message.trim());
          if (typeof first === "string") return first;
        }
      }
    }
  }
  return getApiErrorMessage(error, fallback);
}

// Do not display or log a raw Axios error from a credential form: its
// request config can contain the submitted password.
export function getAccountFormErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AccountValidationError) return error.message;
  if (isAxiosError(error) && error.response?.status === 422) {
    return getApiValidationErrorMessage(error, fallback);
  }
  return fallback;
}
