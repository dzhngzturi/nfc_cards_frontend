import { beforeEach, describe, expect, it, vi } from "vitest";
import api, { authSession } from "../src/api/client";
import { getOrder, confirmOrderByEmail } from "../src/api/orders";

vi.mock("../src/api/client", () => ({
  default: { get: vi.fn() },
  authSession: { getToken: vi.fn(), getSnapshot: vi.fn() },
}));

const guestToken = "12345678-abcd-4123-a123-123456789abc";
const emailToken = "a".repeat(48);
const order = { id: 42, status: "confirmed", payment_status: "unpaid", currency: "EUR", total_cents: 500, email_confirmed_at: null };
const user = { id: 7, name: "Test", email: "test@example.com", role: "user" as const, permissions: [] };
const anonymous = () => {
  vi.mocked(authSession.getSnapshot).mockReturnValue({ status: "anonymous", user: null });
  vi.mocked(authSession.getToken).mockReturnValue(null);
};
const authenticated = () => {
  vi.mocked(authSession.getSnapshot).mockReturnValue({ status: "authenticated", user });
  vi.mocked(authSession.getToken).mockReturnValue("token-7");
};

beforeEach(() => {
  vi.resetAllMocks();
  anonymous();
  vi.mocked(api.get).mockResolvedValue({ data: { order } });
});

describe("authorized order status lookup", () => {
  it("uses only the guest header, never a guest token query parameter", async () => {
    const signal = new AbortController().signal;
    expect(await getOrder(42, { ownerId: null, guestToken }, signal)).toEqual({
      id: 42, status: "confirmed", paymentStatus: "unpaid", totalCents: 500, emailConfirmed: false,
    });
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/orders/42", {
      timeout: 15_000, signal, headers: { Authorization: false, "X-Guest-Token": guestToken },
    });
  });
  it("pins the verified account bearer without a guest token", async () => {
    authenticated();
    await getOrder(42, { ownerId: 7 });
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/orders/42", {
      timeout: 15_000, signal: undefined, headers: { Authorization: "Bearer token-7" },
    });
  });
  it("rejects a guest lookup while authenticated", async () => {
    authenticated();
    await expect(getOrder(42, { ownerId: null, guestToken })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("rejects a lookup under a different account", async () => {
    authenticated();
    await expect(getOrder(42, { ownerId: 8 })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("does not fallback to guest mode for a logged-out account", async () => {
    await expect(getOrder(42, { ownerId: 7 })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it.each(["checking", "unavailable"] as const)("waits for verified session: %s", async (status) => {
    vi.mocked(authSession.getSnapshot).mockReturnValue({ status, user: null });
    await expect(getOrder(42, { ownerId: null, guestToken })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it.each(["", "bad", guestToken + "\n"])("never sends a malformed guest token", async (bad) => {
    await expect(getOrder(42, { ownerId: null, guestToken: bad })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("does not fetch an invalid id", async () => {
    await expect(getOrder(0, { ownerId: null, guestToken })).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("does not display an order returned with a different id", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { order: { ...order, id: 99 } } });
    await expect(getOrder(42, { ownerId: null, guestToken })).rejects.toThrow();
  });
  it("discards order details if the verified account changes before the response", async () => {
    authenticated();
    vi.mocked(api.get).mockImplementationOnce(async () => {
      anonymous();
      return { data: { order } };
    });
    await expect(getOrder(42, { ownerId: 7 })).rejects.toThrow();
  });
  it("discards order details if the guest logs in before the response", async () => {
    vi.mocked(api.get).mockImplementationOnce(async () => {
      authenticated();
      return { data: { order } };
    });
    await expect(getOrder(42, { ownerId: null, guestToken })).rejects.toThrow();
  });
  it("does not interpret an API rejection as successful order status", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("network"));
    await expect(getOrder(42, { ownerId: null, guestToken })).rejects.toThrow("network");
  });
});

describe("email confirmation API contract", () => {
  it("sends the one-time token only on the confirmation request, without the account bearer", async () => {
    authenticated();
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ok: true } });
    expect(await confirmOrderByEmail(42, emailToken)).toEqual({ ok: true });
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/orders/confirm", {
      timeout: 15_000, headers: { Authorization: false }, params: { order_id: 42, token: emailToken },
    });
  });
  it.each([null, {}, { ok: false }, { ok: "true" }])("rejects non-confirming responses %j", async (data) => {
    vi.mocked(api.get).mockResolvedValueOnce({ data });
    await expect(confirmOrderByEmail(42, emailToken)).rejects.toThrow();
  });
  it("never dispatches a bad token or id", async () => {
    await expect(confirmOrderByEmail(42, "bad")).rejects.toThrow();
    await expect(confirmOrderByEmail(0, emailToken)).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("propagates uncertainty rather than reporting confirmation", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("timeout"));
    await expect(confirmOrderByEmail(42, emailToken)).rejects.toThrow("timeout");
  });
});
