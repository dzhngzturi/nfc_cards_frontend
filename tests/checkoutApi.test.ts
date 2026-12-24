import { describe, expect, it, vi } from "vitest";
import type { CreateOrderPayload } from "../src/api/orders";
import api, { authSession } from "../src/api/client";
import { createOrder } from "../src/api/orders";

vi.mock("../src/api/client", () => ({
    default: { post: vi.fn() },
    authSession: { getToken: vi.fn(), getSnapshot: vi.fn() },
}));

const payload: CreateOrderPayload = {
    idempotency_key: "12345678-abcd-4123-a123-123456789abc", customer_name: "Test", customer_email: "test@example.com",
    customer_phone: "123456789", shipping_address: "Test address",
    currency: "EUR", payment_method: "cash_on_delivery",
    items: [{ product_id: 1, quantity: 1, customization: null }],
};

describe("checkout API owner and request contract", () => {
    it("sends the original body and key without attaching a different authenticated session to guest requests", async () => {
        vi.resetAllMocks();
        vi.mocked(authSession.getSnapshot).mockReturnValue({ status: "anonymous", user: null });
        vi.mocked(authSession.getToken).mockReturnValue(null);
        vi.mocked(api.post).mockResolvedValue({ data: { order: { id: 9 } } });
        expect(await createOrder(payload, null)).toEqual({ id: 9 });
        const { idempotency_key, ...body } = payload;
        expect(api.post).toHaveBeenCalledExactlyOnceWith("/orders", body, {
            timeout: 30_000, headers: { "Idempotency-Key": idempotency_key, Authorization: false },
        });
    });

    it("pins the verified authenticated owner token", async () => {
        vi.resetAllMocks();
        vi.mocked(authSession.getSnapshot).mockReturnValue({
            status: "authenticated", user: { id: 7, name: "Test", email: "test@example.com", role: "user", permissions: [] },
        });
        vi.mocked(authSession.getToken).mockReturnValue("token-7");
        vi.mocked(api.post).mockResolvedValue({ data: { order: { id: 9 } } });
        await createOrder(payload, 7);
        const { idempotency_key, ...body } = payload;
        expect(api.post).toHaveBeenCalledExactlyOnceWith("/orders", body, {
            timeout: 30_000, headers: { "Idempotency-Key": idempotency_key, Authorization: "Bearer token-7" },
        });
    });

    it.each([null, 8])("does not send if the verified owner changed to/from %s", async (ownerId) => {
        vi.resetAllMocks();
        vi.mocked(authSession.getSnapshot).mockReturnValue({
            status: "authenticated", user: { id: 7, name: "Test", email: "test@example.com", role: "user", permissions: [] },
        });
        vi.mocked(authSession.getToken).mockReturnValue("token-7");
        await expect(createOrder(payload, ownerId)).rejects.toThrow();
        expect(api.post).not.toHaveBeenCalled();
    });

    it.each(["checking", "unavailable"] as const)("does not send while session status is %s", async (status) => {
        vi.resetAllMocks();
        vi.mocked(authSession.getSnapshot).mockReturnValue({ status, user: null });
        vi.mocked(authSession.getToken).mockReturnValue("token");
        await expect(createOrder(payload, null)).rejects.toThrow();
        expect(api.post).not.toHaveBeenCalled();
    });
});
