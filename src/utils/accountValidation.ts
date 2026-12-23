// Keep these limits aligned with App\Support\PasswordRules on the API.
// JS string.length counts UTF-16 code units; Laravel's min counts Unicode
// code points, whereas bcrypt's maximum is measured in UTF-8 bytes.
export const ACCOUNT_FIELD_MAX_CHARACTERS = 255;
export const NEW_PASSWORD_MIN_CHARACTERS = 12;
export const NEW_PASSWORD_MAX_BYTES = 72;
export const LOGIN_PASSWORD_MAX_BYTES = 4096;

export const NEW_PASSWORD_HINT =
  `Минимум ${NEW_PASSWORD_MIN_CHARACTERS} символа, максимум ${NEW_PASSWORD_MAX_BYTES} UTF-8 байта (буквите на кирилица заемат повече от един байт).`;

export class AccountValidationError extends Error {
  readonly field: "name" | "email" | "password";

  constructor(field: "name" | "email" | "password", message: string) {
    super(message);
    this.name = "AccountValidationError";
    this.field = field;
  }
}

function characterCount(value: string): number {
  return Array.from(value).length;
}

function utf8ByteCount(value: string): number {
  return new TextEncoder().encode(value).length;
}

// PHP's JSON decoder rejects unpaired UTF-16 surrogates. TextEncoder would
// otherwise silently replace them, changing the entered credential.
function isValidUnicode(value: string): boolean {
  return !/[\uD800-\uDFFF]/u.test(value);
}

function passwordValue(value: unknown): string {
  if (typeof value !== "string" || /^[ \t\r\n\v\0]*$/.test(value)) {
    throw new AccountValidationError("password", "Паролата е задължителна.");
  }
  if (value.includes("\0") || !isValidUnicode(value)) {
    throw new AccountValidationError("password", "Паролата съдържа недопустим символ.");
  }
  return value;
}

function checkPasswordBytes(value: string, maximum: number): void {
  if (utf8ByteCount(value) > maximum) {
    throw new AccountValidationError("password", `Паролата не може да надвишава ${maximum} UTF-8 байта.`);
  }
}

// No trimming, truncation, normalization, generation or hashing in the UI.
export function validateNewPassword(value: unknown): string {
  const password = passwordValue(value);
  if (characterCount(password) < NEW_PASSWORD_MIN_CHARACTERS) {
    throw new AccountValidationError("password", `Паролата трябва да съдържа поне ${NEW_PASSWORD_MIN_CHARACTERS} символа.`);
  }
  checkPasswordBytes(password, NEW_PASSWORD_MAX_BYTES);
  if (/^\p{White_Space}+$/u.test(password)) {
    throw new AccountValidationError("password", "Паролата не може да съдържа само празни символи.");
  }
  return password;
}

// Legacy passwords shorter than 12 characters or longer than 72 bytes must
// remain usable. Do not apply new-account rules to login.
export function validateLoginPassword(value: unknown): string {
  const password = passwordValue(value);
  checkPasswordBytes(password, LOGIN_PASSWORD_MAX_BYTES);
  return password;
}

export function validateAccountEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim() : "";
  if (!email) throw new AccountValidationError("email", "Имейлът е задължителен.");
  if (!isValidUnicode(email) || email.includes("\0")) {
    throw new AccountValidationError("email", "Имейлът съдържа недопустим символ.");
  }
  if (characterCount(email) > ACCOUNT_FIELD_MAX_CHARACTERS) {
    throw new AccountValidationError("email", `Имейлът не може да надвишава ${ACCOUNT_FIELD_MAX_CHARACTERS} символа.`);
  }
  // Common missing-address mistakes. The native email input and Laravel
  // remain responsible for the complete email syntax and uniqueness checks.
  if (!/^[^\s@]+@[^\s@]+$/u.test(email)) {
    throw new AccountValidationError("email", "Въведете валиден имейл.");
  }
  return email;
}

export function validateAccountDetails(input: { name: unknown; email: unknown }) {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) throw new AccountValidationError("name", "Името е задължително.");
  if (!isValidUnicode(name) || name.includes("\0")) {
    throw new AccountValidationError("name", "Името съдържа недопустим символ.");
  }
  if (characterCount(name) > ACCOUNT_FIELD_MAX_CHARACTERS) {
    throw new AccountValidationError("name", `Името не може да надвишава ${ACCOUNT_FIELD_MAX_CHARACTERS} символа.`);
  }
  return { name, email: validateAccountEmail(input.email) };
}

export function validateNewAccount(input: { name: unknown; email: unknown; password: unknown }) {
  return { ...validateAccountDetails(input), password: validateNewPassword(input.password) };
}

export function validateLoginCredentials(email: unknown, password: unknown) {
  return { email: validateAccountEmail(email), password: validateLoginPassword(password) };
}
