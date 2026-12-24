import { describe, expect, it } from "vitest";
import {
  getApiErrorMessage, getApiValidationErrorMessage, getAccountFormErrorMessage, getLoginErrorMessage, getOperationErrorMessage,
} from "../src/api/errors";
import {
  getHttpStatus, getResponseStatus, getHttpErrorKind, getValidationMessages, getCheckoutFailureStatus, safeErrorText,
} from "../src/api/httpErrors";
import { getApiRequestPath } from "../src/api/requestScope";

const response = (status: unknown, data: unknown = {}) => ({ isAxiosError: true, response: { status, data } });
const fallback = "Операцията не беше изпълнена.";

describe("HTTP error normalization", () => {
  it.each([401, 403, 404, 409, 422, 429, 500, 503])("preserves numeric status %s", status => {
    expect(getHttpStatus(response(status))).toBe(status);
  });
  it.each([null, "422", NaN, 0, 99, 600, 422.5])("rejects invalid HTTP status %#", status => {
    expect(getHttpStatus(response(status))).toBeUndefined();
  });
  it("does not interpret ordinary errors as transport errors", () => {
    expect(getHttpStatus({ response: { status: 401 } })).toBeUndefined();
    expect(getResponseStatus({ response: { status: 410 } })).toBe(410);
    expect(getHttpErrorKind(new Error("local"))).toBe("other");
  });
  it.each([
    ["ERR_NETWORK", "network"], ["ECONNABORTED", "timeout"], ["ETIMEDOUT", "timeout"],
    ["ERR_CANCELED", "cancelled"], ["ERR_BAD_OPTION", "transport"],
  ])("recognizes transport code %s", (code, kind) => {
    expect(getHttpErrorKind({ isAxiosError: true, code })).toBe(kind);
  });
  it("uses the first valid Laravel field message", () => {
    const error = response(422, { message: "Other", errors: { name: [null, "", "  Въведи име.  "], email: ["Невалиден имейл."] } });
    expect(getValidationMessages(error)).toEqual(["Въведи име.", "Невалиден имейл."]);
    expect(getApiValidationErrorMessage(error, fallback)).toBe("Въведи име.");
  });
  it.each([null, [], "bad", { name: "not-an-array" }, { name: [null, {}] }, { name: [""] }].map(errors => [errors]))("ignores malformed validation fields %#", errors => {
    const error = response(422, { errors });
    expect(getValidationMessages(error)).toEqual([]);
    expect(getCheckoutFailureStatus(error)).toBeUndefined();
  });
  it("ignores inherited validation fields and prototype keys", () => {
    const error = response(422, { errors: JSON.parse('{"__proto__":["bad"],"constructor":["bad"],"email":["valid"]}') });
    expect(getValidationMessages(error)).toEqual(["valid"]);
    expect(getValidationMessages(response(422, { errors: Object.create({ name: ["bad"] }) }))).toEqual([]);
  });
  it("keeps the original order recovery status only for confirmed Laravel validation", () => {
    expect(getCheckoutFailureStatus(response(422, { errors: { name: ["Required"] } }))).toBe(422);
    expect(getCheckoutFailureStatus(response(422, { message: "Proxy error" }))).toBeUndefined();
    expect(getCheckoutFailureStatus(response(409))).toBe(409);
    expect(getCheckoutFailureStatus(response(429))).toBe(429);
    expect(getCheckoutFailureStatus(response(500))).toBe(500);
  });
  it("does not treat a cancelled request as a rejected order", () => {
    expect(getCheckoutFailureStatus({ ...response(422, { errors: { name: ["Required"] } }), code: "ERR_CANCELED" })).toBeUndefined();
  });
});

describe("safe user-facing error messages", () => {
  it.each([400, 409, 422])("preserves the structured business message for %s", status => {
    expect(getApiErrorMessage(response(status, { message: "Провери данните." }), fallback)).toBe("Провери данните.");
  });
  it.each([500, 502, 503, 504])("does not expose server failure payloads %s", status => {
    const error = response(status, { message: "PRIVATE SERVER MESSAGE", errors: { password: ["secret"] } });
    expect(getApiErrorMessage(error, fallback)).toBe(fallback);
    expect(getApiValidationErrorMessage(error, fallback)).toBe(fallback);
  });
  it.each(["<html>bad gateway</html>", "SQLSTATE[123] secret", "stack trace", "Illuminate\\Database\\Exception", "a".repeat(501), "\u0001secret"])("rejects unsafe display message %#", value => {
    expect(safeErrorText(value)).toBeUndefined();
    expect(getApiErrorMessage(response(400, { message: value }), fallback)).toBe(fallback);
  });
  it("does not display arbitrary HTML/text response bodies", () => {
    expect(getApiErrorMessage(response(400, "<html>proxy</html>"), fallback)).toBe(fallback);
    expect(getApiErrorMessage(response(400, "raw body"), fallback)).toBe(fallback);
  });
  it("does not expose a debug envelope even for 422", () => {
    const error = response(422, { message: "secret", errors: { field: ["secret"] }, trace: [] });
    expect(getApiValidationErrorMessage(error, fallback)).toBe(fallback);
    expect(getCheckoutFailureStatus(error)).toBeUndefined();
  });
  it.each([401, 403, 429])("substitutes a safe Bulgarian status message for %s", status => {
    const message = getApiErrorMessage(response(status, { message: "SECRET" }), fallback);
    expect(message).not.toBe(fallback);
    expect(message).not.toContain("SECRET");
  });
  it("does not expose cancellation or arbitrary local exception in API-only messages", () => {
    expect(getApiErrorMessage({ isAxiosError: true, code: "ERR_CANCELED", message: "private" }, fallback)).toBe(fallback);
    expect(getApiErrorMessage(new Error("private"), fallback)).toBe(fallback);
  });
  it("preserves intentional local operation errors but not Axios internals", () => {
    expect(getOperationErrorMessage(new Error("Невалидна снимка."), fallback)).toBe("Невалидна снимка.");
    const error = Object.assign(new Error("private request config"), { isAxiosError: true });
    expect(getOperationErrorMessage(error, fallback)).toBe(fallback);
  });
  it("does not expose login or credential form server messages", () => {
    const error = response(401, { message: "private password" });
    expect(getLoginErrorMessage(error)).toBe("Невалиден email или парола.");
    expect(getAccountFormErrorMessage(error, fallback)).toBe(fallback);
    expect(getLoginErrorMessage(response(429))).toContain("Твърде много");
  });
});

describe("API credential request scope", () => {
  const base = "https://api.example.test/api";
  it.each(["/profile", "/orders/123?foo=bar", "/admin/products/", "/public/cards/test#fragment"])("allows a configured API path %s", path => {
    expect(getApiRequestPath(path, base, base)).not.toBeNull();
  });
  it.each(["https://outside.test/profile", "//outside.test", "/\\outside.test", "/../profile", "/%2e%2e/profile", "/a/%2fprofile", "/a/%5Cprofile", "profile", " /profile", "/\nprofile"])("does not carry credentials to ambiguous paths %#", path => {
    expect(getApiRequestPath(path, base, base)).toBeNull();
  });
  it("rejects overrides of the configured base URL", () => {
    expect(getApiRequestPath("/profile", "https://outside.test/api", base)).toBeNull();
    expect(getApiRequestPath("/profile", undefined, base)).toBeNull();
  });
  it("normalizes the exact path used for auth response handling", () => {
    expect(getApiRequestPath("/admin/products/?page=2", base, base)).toBe("/admin/products");
  });
});
