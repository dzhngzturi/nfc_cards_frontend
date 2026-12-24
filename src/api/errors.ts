import { AccountValidationError } from "../utils/accountValidation";
import { MoneyValidationError } from "../utils/money";
import { CatalogValidationError } from "../features/catalog/validation";
import { SessionError } from "../context/session";
import {
  getClientResponseMessage, getHttpErrorKind, getHttpStatus, getValidationMessages, safeErrorText,
} from "./httpErrors";

export { getCheckoutFailureStatus, getHttpErrorKind, getHttpStatus } from "./httpErrors";

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const status = getHttpStatus(error);
  if (status === 401) return "Потребителската сесия е невалидна. Влез отново.";
  if (status === 403) return "Нямаш необходимите права за тази операция.";
  if (status === 429) return "Твърде много заявки. Опитай отново след малко.";
  if (getHttpErrorKind(error) === "timeout") return "Времето за заявката изтече. Опитай отново.";
  if (getHttpErrorKind(error) === "network") return "Неуспешна връзка със сървъра. Провери интернет връзката си.";
  return getClientResponseMessage(error) ?? fallback;
}

export function getApiValidationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof MoneyValidationError || error instanceof CatalogValidationError) return error.message;
  return getValidationMessages(error)[0] ?? getApiErrorMessage(error, fallback);
}

// Never reflect raw server errors from credential submission.
export function getAccountFormErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AccountValidationError) return error.message;
  if (getHttpStatus(error) === 422) return getApiValidationErrorMessage(error, fallback);
  return fallback;
}

export function getLoginErrorMessage(error: unknown): string {
  if (error instanceof SessionError || error instanceof AccountValidationError) return error.message;
  const status = getHttpStatus(error);
  if (status === 401 || status === 403 || status === 422) return "Невалиден email или парола.";
  if (status === 429) return "Твърде много опити за вход. Опитай отново след малко.";
  if (getHttpErrorKind(error) !== "other" || status !== undefined) {
    return "Входът временно не е достъпен. Провери връзката си и опитай отново.";
  }
  return "Неуспешен вход. Опитай отново.";
}

/** Mixed operations (e.g. image validation and HTTP upload): preserve intentional
 * local Error messages, but do not use Axios error.message or request config. */
export function getOperationErrorMessage(error: unknown, fallback: string): string {
  if (getHttpStatus(error) !== undefined || getHttpErrorKind(error) !== "other") {
    return getApiValidationErrorMessage(error, fallback);
  }
  // An Axios error can also have no response or recognized network code.
  if (error instanceof Error && Object.getPrototypeOf(error) === Error.prototype) {
    return safeErrorText(error.message) ?? fallback;
  }
  return getApiValidationErrorMessage(error, fallback);
}
