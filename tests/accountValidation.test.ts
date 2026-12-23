import { describe, expect, it } from "vitest";
import {
  AccountValidationError,
  ACCOUNT_FIELD_MAX_CHARACTERS,
  NEW_PASSWORD_MIN_CHARACTERS,
  NEW_PASSWORD_MAX_BYTES,
  LOGIN_PASSWORD_MAX_BYTES,
  validateAccountDetails,
  validateAccountEmail,
  validateNewAccount,
  validateNewPassword,
  validateLoginPassword,
  validateLoginCredentials,
} from "../src/utils/accountValidation";

describe("A21 password policy", () => {
  it("uses the backend limits", () => {
    expect(NEW_PASSWORD_MIN_CHARACTERS).toBe(12);
    expect(NEW_PASSWORD_MAX_BYTES).toBe(72);
    expect(LOGIN_PASSWORD_MAX_BYTES).toBe(4096);
    expect(ACCOUNT_FIELD_MAX_CHARACTERS).toBe(255);
  });

  it.each([
    ["missing", undefined],
    ["null", null],
    ["empty", ""],
    ["boolean", true],
    ["number", 123456789012],
    ["array", ["Abcd12345678"]],
    ["object", { password: "Abcd12345678" }],
    ["11 ASCII characters", "Abcd1234567"],
    ["11 Cyrillic characters", "я".repeat(11)],
    ["11 supplementary characters", "😀".repeat(11)],
    ["73 ASCII bytes", "A".repeat(73)],
    ["74 Cyrillic bytes", "я".repeat(37)],
    ["76 emoji bytes", "😀".repeat(19)],
    ["NUL", "StrongPassword123\0suffix"],
    ["whitespace only", " ".repeat(12)],
    ["Unicode whitespace only", "\u00A0".repeat(12)],
    ["unpaired surrogate", "Abcd12345678\uD800"],
  ])("rejects a new password: %s", (_, value) => {
    expect(() => validateNewPassword(value)).toThrow(AccountValidationError);
  });

  it.each([
    ["12 ASCII characters", "Abcd12345678"],
    ["12 Cyrillic characters", "я".repeat(12)],
    ["12 emoji Unicode code points", "😀".repeat(12)],
    ["72 ASCII bytes", "A".repeat(72)],
    ["72 Cyrillic bytes", "я".repeat(36)],
    ["72 emoji bytes", "😀".repeat(18)],
    ["mixed 72-byte boundary", "a".repeat(68) + "😀"],
    ["outer spaces", "  MyPassword123  "],
    ["hash-shaped literal", "$2y$10$" + "a".repeat(53)],
    ["combining marks preserved", "e\u0301".repeat(12)],
  ])("accepts and preserves a new password: %s", (_, value) => {
    expect(validateNewPassword(value)).toBe(value);
  });

  it.each([
    ["73 mixed bytes", "a".repeat(69) + "😀"],
    ["73 mixed Cyrillic bytes", "a" + "я".repeat(36)],
  ])("rejects byte overflow: %s", (_, value) => {
    expect(() => validateNewPassword(value)).toThrow("72 UTF-8 байта");
  });

  it.each([
    "password",
    "  old  ",
    "a".repeat(73),
    "я".repeat(2048),
    "a".repeat(4096),
    "\u00A0".repeat(12),
    "😀".repeat(1024),
  ])("preserves a legacy login password within the login limit", (value) => {
    expect(validateLoginPassword(value)).toBe(value);
  });

  it.each([
    undefined, null, "", "   ", true, 123, ["password"],
    "password\0suffix", "a".repeat(4097), "я".repeat(2049), "\uD800",
  ].map((value) => [value]))("rejects invalid login password payload %#", (value) => {
    expect(() => validateLoginPassword(value)).toThrow(AccountValidationError);
  });

  it("does not include a rejected password in the error message", () => {
    const value = "sensitive".repeat(12);
    try {
      validateNewPassword(value);
      throw new Error("Expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(AccountValidationError);
      expect(String(error)).not.toContain(value);
      expect(error).toMatchObject({ field: "password" });
    }
  });
});

describe("account fields", () => {
  it("normalizes name and email but never password", () => {
    expect(validateNewAccount({
      name: "  Иван Петров  ",
      email: "  Customer@example.test ",
      password: "  MyPassword123  ",
    })).toEqual({
      name: "Иван Петров",
      email: "Customer@example.test",
      password: "  MyPassword123  ",
    });
  });
  it("validates an edit without requiring any password", () => {
    expect(validateAccountDetails({ name: " New name ", email: " new@example.test " }))
      .toEqual({ name: "New name", email: "new@example.test" });
  });
  it("measures name length in code points", () => {
    const name = "😀".repeat(255);
    expect(validateAccountDetails({ name, email: "a@example.test" }).name).toBe(name);
    expect(() => validateAccountDetails({ name: name + "a", email: "a@example.test" })).toThrow("255");
  });
  it.each(["", "  ", null, 123, "Abc\0", "\uD800"])("rejects invalid name %#", (name) => {
    expect(() => validateAccountDetails({ name, email: "a@example.test" })).toThrow(AccountValidationError);
  });
  it.each(["", "  ", null, 123, "not-an-email", "@example.test", "abc@", "a@b@c", "a b@example.test", "a\0@example.test", "a".repeat(256) + "@example.test"])(
    "rejects invalid email %#",
    (email) => expect(() => validateAccountEmail(email)).toThrow(AccountValidationError),
  );
  it("preserves email case and legacy password on login", () => {
    expect(validateLoginCredentials("  Customer@example.test ", "old"))
      .toEqual({ email: "Customer@example.test", password: "old" });
  });
});
