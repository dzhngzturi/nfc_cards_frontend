import { describe, expect, it } from "vitest";
import {
  parseOrderId, parseConfirmationLink, parseVerifiedOrder, confirmationFailure, orderLookupFailure,
  ORDER_STATUSES, PAYMENT_STATUSES,
} from "../src/features/commerce/orderStatus";

const base = {
  id: 42, status: "pending", payment_status: "unpaid", currency: "EUR", total_cents: 500,
  email_confirmed_at: null,
};
const token = "A".repeat(48);

describe("order status route and response", () => {
  it.each(["1", "42", String(Number.MAX_SAFE_INTEGER)])("accepts a canonical id %s", (raw) => {
    expect(parseOrderId(raw)).toBe(Number(raw));
  });
  it.each([undefined, null, "", "0", "01", "-1", "+1", "1.5", "1e2", " 42", "42\n", "9007199254740992", 42])("rejects invalid id %j", (raw) => {
    expect(parseOrderId(raw)).toBeNull();
  });
  it("extracts only verified status fields and not customer data", () => {
    expect(parseVerifiedOrder({ ...base, customer_email: "private@example.com", guest_token: "secret" }, 42)).toEqual({
      id: 42, status: "pending", paymentStatus: "unpaid", totalCents: 500, emailConfirmed: false,
    });
  });
  it.each(ORDER_STATUSES)("preserves real lifecycle status %s", (status) => {
    expect(parseVerifiedOrder({ ...base, status }, 42).status).toBe(status);
  });
  it.each(PAYMENT_STATUSES)("preserves real payment state %s", (payment_status) => {
    expect(parseVerifiedOrder({ ...base, payment_status }, 42).paymentStatus).toBe(payment_status);
  });
  it("keeps email confirmation separate from order and payment status", () => {
    expect(parseVerifiedOrder({ ...base, email_confirmed_at: "2026-12-24T08:00:00.000000Z" }, 42)).toEqual({
      id: 42, status: "pending", paymentStatus: "unpaid", totalCents: 500, emailConfirmed: true,
    });
  });
  it.each([null, {}, { ...base, id: 43 }, { ...base, id: "42" }, { ...base, status: "success" },
    { ...base, payment_status: "success" }, { ...base, email_confirmed_at: undefined },
    { ...base, email_confirmed_at: "unknown" }, { ...base, email_confirmed_at: true },
    { ...base, total_cents: -1 }, { ...base, total_cents: "500" }, { ...base, currency: "USD" },
  ])("rejects malformed or mismatched order %j", (raw) => {
    expect(() => parseVerifiedOrder(raw, 42)).toThrow();
  });
});

describe("email confirmation link", () => {
  it("accepts the exact backend token format", () => {
    expect(parseConfirmationLink(new URLSearchParams({ order_id: "42", token }))).toEqual({ orderId: 42, token });
  });
  it.each([
    "", "order_id=42", `token=${token}`, `order_id=0&token=${token}`,
    `order_id=42&token=${token}&order_id=43`,
    `order_id=42&token=${token}&token=${token}`,
    `order_id=42&token=${token}%0A`, `order_id=42&token=%20${token}`,
    "order_id=42&token=invalid",
  ])("rejects malformed links without a request", (query) => {
    expect(parseConfirmationLink(new URLSearchParams(query))).toBeNull();
  });
  it.each([400, 404, 422])("does not claim success or recommend repeating a definitively invalid/used link (%s)", (status) => {
    expect(confirmationFailure(status).retry).toBe(false);
  });
  it.each([undefined, 408, 429, 500, 503])("permits manual retry after uncertain confirmation (%s)", (status) => {
    expect(confirmationFailure(status).retry).toBe(true);
  });
  it.each([401, 403, 404])("treats inaccessible order status %s uniformly", (status) => {
    expect(orderLookupFailure(status)).toEqual(orderLookupFailure(403));
    expect(orderLookupFailure(status).retry).toBe(false);
  });
  it.each([undefined, 429, 500])("allows retry when status could not be verified (%s)", (status) => {
    expect(orderLookupFailure(status).retry).toBe(true);
  });
});
