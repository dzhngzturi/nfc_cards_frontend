import { describe, expect, it, vi } from "vitest";
import type { CartItem } from "../src/features/commerce/cart";
import {
    createPendingOrder,
    readPendingOrder,
    clearPendingOrder,
    LEGACY_ORDER_STORAGE_KEY,
    PENDING_ORDER_STORAGE_KEY,
} from "../src/features/commerce/orderIdempotency";
import { submitPendingOrder, sameCartSnapshot } from "../src/features/commerce/checkoutSubmission";
import { readGuestOrderReceipt, ORDER_RECEIPT_PREFIX } from "../src/features/commerce/orderReceipt";
import { MAX_MONEY_CENTS } from "../src/utils/money";

const contact = { name: "Customer Name", email: "customer@example.com", phone: "+359881234567", address: "Test address" };
const cart: CartItem[] = [{
    cart_item_id: "one", product_id: 1, product_slug: "review", product_variant_id: null, quantity: 2,
    customization: { type: "review", data: {
        business_name: "Business", destination_url: "https://example.com",
        logo_path: "uploads/tmp/logo.webp", logo_url: "/storage/uploads/tmp/logo.webp",
        logo_upload_token: "a".repeat(64), logo_expires_at: "2000-01-01T00:00:00Z",
    } },
}];
const key = "12345678-abcd-4123-a123-123456789abc";
const response = { id: 42, guest_token: key, currency: "EUR", status: "pending", payment_status: "unpaid", total_cents: 500 };

function memoryStorage() {
    const data = new Map<string, string>();
    return {
        getItem: (id: string) => data.get(id) ?? null,
        setItem: (id: string, value: string) => { data.set(id, value); },
        removeItem: (id: string) => { data.delete(id); },
    };
}

function fixture(ownerId: number | null = null) {
    const storage = memoryStorage();
    const { attempt, fresh } = createPendingOrder(contact, "cash_on_delivery", cart, ownerId, storage);
    const deps = {
        send: vi.fn(async (): Promise<unknown> => ({
            ...response, guest_token: ownerId === null ? key : null,
        })),
        removePurchased: vi.fn(() => undefined),
        statusOf: (error: unknown) => typeof error === "number" ? error : undefined,
        validationMessage: () => "Invalid contact details",
    };
    return { storage, attempt, fresh, deps };
}

describe("checkout attempt storage", () => {
    it("stores the exact immutable request before sending, including expired logo token", () => {
        const { storage, attempt, fresh } = fixture();
        expect(fresh).toBe(true);
        expect(readPendingOrder(storage)).toEqual(attempt);
        expect(attempt.payload.customer_email).toBe(contact.email);
        expect(JSON.parse(attempt.payload.items[0].customization as string)).toMatchObject({ logo_upload_token: "a".repeat(64) });
        expect(attempt.payload.items[0]).not.toHaveProperty("cart_item_id");
    });

    it("preserves the original payload after editing the caller's cart or contact", () => {
        const storage = memoryStorage();
        const draft = structuredClone(cart);
        const details = { ...contact };
        const { attempt } = createPendingOrder(details, "bank_transfer", draft, 7, storage);
        draft[0].quantity = 9;
        details.name = "Changed name";
        expect(readPendingOrder(storage)).toEqual(attempt);
        expect(attempt.cart[0].quantity).toBe(2);
        expect(attempt.payload.customer_name).toBe(contact.name);
        expect(attempt.ownerId).toBe(7);
    });

    it("does not allow a new request to overwrite a saved pending attempt", () => {
        const { storage, attempt } = fixture();
        expect(() => createPendingOrder(contact, "bank_transfer", cart, null, storage)).toThrow();
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("uses a legacy key rather than generating a new one", () => {
        const storage = memoryStorage();
        storage.setItem(LEGACY_ORDER_STORAGE_KEY, key);
        expect(readPendingOrder(storage)).toEqual({ kind: "legacy", key });
        const { attempt, fresh } = createPendingOrder(contact, "cash_on_delivery", cart, null, storage);
        expect(attempt.payload.idempotency_key).toBe(key);
        expect(fresh).toBe(false);
        expect(clearPendingOrder(key, storage)).toBe(true);
        expect(readPendingOrder(storage)).toBeNull();
    });

    it.each(["bad-json", "null", "{}", "[]", '{"kind":"pending"}'])("fails closed for corrupt pending storage %s", (raw) => {
        const storage = memoryStorage();
        storage.setItem(PENDING_ORDER_STORAGE_KEY, raw);
        expect(() => readPendingOrder(storage)).toThrow();
        expect(() => createPendingOrder(contact, "cash_on_delivery", cart, null, storage)).toThrow();
        expect(storage.getItem(PENDING_ORDER_STORAGE_KEY)).toBe(raw);
    });

    it("fails closed for invalid legacy keys", () => {
        const storage = memoryStorage();
        storage.setItem(LEGACY_ORDER_STORAGE_KEY, "bad");
        expect(() => readPendingOrder(storage)).toThrow();
        expect(storage.getItem(LEGACY_ORDER_STORAGE_KEY)).toBe("bad");
    });

    it("rejects a tampered saved body that no longer matches the original cart", () => {
        const { storage, attempt } = fixture();
        attempt.payload.items[0].quantity = 10;
        storage.setItem(PENDING_ORDER_STORAGE_KEY, JSON.stringify(attempt));
        expect(() => readPendingOrder(storage)).toThrow();
    });

    it("does not clear another attempt", () => {
        const { storage, attempt } = fixture();
        expect(clearPendingOrder(key, storage)).toBe(false);
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("fails before dispatch when sessionStorage writes are unavailable", () => {
        const storage = memoryStorage();
        storage.setItem = () => { throw new Error("quota"); };
        expect(() => createPendingOrder(contact, "cash_on_delivery", cart, null, storage)).toThrow();
        expect(readPendingOrder(storage)).toBeNull();
    });

    it("fails closed when storage claims success but did not retain the snapshot", () => {
        const storage = memoryStorage();
        storage.setItem = () => undefined;
        expect(() => createPendingOrder(contact, "cash_on_delivery", cart, null, storage)).toThrow();
    });

    it.each([{ ...contact, phone: "abc" }, { ...contact, address: "" }])("does not save invalid contact data", (invalid) => {
        const storage = memoryStorage();
        expect(() => createPendingOrder(invalid, "cash_on_delivery", cart, null, storage)).toThrow();
        expect(readPendingOrder(storage)).toBeNull();
    });

    it("detects changed cart contents before the first checkout", () => {
        expect(sameCartSnapshot(cart, structuredClone(cart))).toBe(true);
        expect(sameCartSnapshot(cart, [{ ...cart[0], quantity: 3 }])).toBe(false);
        expect(sameCartSnapshot(cart, [])).toBe(false);
    });
});

describe("checkout submission and recovery", () => {
    it("cleans up only the original purchased snapshot after a valid confirmation", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        const result = await submitPendingOrder(attempt, null, fresh, deps, storage);
        expect(result).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: false });
        expect(deps.send).toHaveBeenCalledExactlyOnceWith(attempt.payload, null);
        expect(deps.removePurchased).toHaveBeenCalledExactlyOnceWith(attempt.cart);
        expect(readPendingOrder(storage)).toBeNull();
    });

    it("saves the authorized guest receipt before removing purchased items", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.removePurchased.mockImplementationOnce(() => {
            expect(readGuestOrderReceipt(42, storage)).toBe(key);
        });
        expect(await submitPendingOrder(attempt, null, fresh, deps, storage)).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: false });
        expect(readPendingOrder(storage)).toBeNull();
        expect(readGuestOrderReceipt(42, storage)).toBe(key);
    });

    it("retains the request and cart if guest receipt storage fails, then recovers with the same key", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        const write = storage.setItem;
        storage.setItem = (name, value) => {
            if (name.startsWith(ORDER_RECEIPT_PREFIX)) throw new Error("quota");
            write(name, value);
        };
        expect(await submitPendingOrder(attempt, null, fresh, deps, storage)).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: true });
        expect(deps.removePurchased).not.toHaveBeenCalled();
        expect(readPendingOrder(storage)).toEqual(attempt);
        storage.setItem = write;
        expect(await submitPendingOrder(attempt, null, false, deps, storage)).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: false });
        expect(deps.send).toHaveBeenNthCalledWith(2, attempt.payload, null);
        expect(readGuestOrderReceipt(42, storage)).toBe(key);
    });

    it("does not save a guest receipt for an authenticated order", async () => {
        const { storage, attempt, fresh, deps } = fixture(7);
        expect((await submitPendingOrder(attempt, 7, fresh, deps, storage)).kind).toBe("confirmed");
        expect(readGuestOrderReceipt(42, storage)).toBeNull();
    });

    it("replays the exact original payload after an ambiguous error and a reconstructed page", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.send.mockRejectedValueOnce(new Error("connection lost"));
        expect((await submitPendingOrder(attempt, null, fresh, deps, storage)).kind).toBe("uncertain");
        expect(deps.removePurchased).not.toHaveBeenCalled();
        const saved = readPendingOrder(storage);
        if (saved?.kind !== "pending") throw new Error("missing snapshot");
        expect((await submitPendingOrder(saved, null, false, deps, storage)).kind).toBe("confirmed");
        expect(deps.send).toHaveBeenNthCalledWith(1, attempt.payload, null);
        expect(deps.send).toHaveBeenNthCalledWith(2, attempt.payload, null);
        expect(readPendingOrder(storage)).toBeNull();
    });

    it("blocks a concurrent retry from another component instance in the same tab", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        let finish!: (value: unknown) => void;
        deps.send.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
        const first = submitPendingOrder(attempt, null, fresh, deps, storage);
        expect((await submitPendingOrder(attempt, null, false, deps, storage)).kind).toBe("blocked");
        expect(deps.send).toHaveBeenCalledTimes(1);
        finish(response);
        expect((await first).kind).toBe("confirmed");
    });

    it("releases the key after a definitive first 422 so corrected details can be submitted", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.send.mockRejectedValueOnce(422);
        expect(await submitPendingOrder(attempt, null, fresh, deps, storage)).toEqual({ kind: "rejected", message: "Invalid contact details" });
        expect(deps.removePurchased).not.toHaveBeenCalled();
        const corrected = createPendingOrder({ ...contact, address: "Correct address" }, "cash_on_delivery", cart, null, storage);
        expect(corrected.attempt.payload.idempotency_key).not.toBe(attempt.payload.idempotency_key);
    });

    it.each([undefined, 400, 401, 403, 404, 408, 500, 503])("retains the snapshot after ambiguous status %s", async (status) => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.send.mockRejectedValueOnce(status);
        expect((await submitPendingOrder(attempt, null, fresh, deps, storage)).kind).toBe("uncertain");
        expect(readPendingOrder(storage)).toEqual(attempt);
        expect(deps.removePurchased).not.toHaveBeenCalled();
    });

    it.each([[409, "conflict"], [429, "rateLimited"]] as const)("retains the same key on status %s", async (status, kind) => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.send.mockRejectedValueOnce(status);
        expect((await submitPendingOrder(attempt, null, fresh, deps, storage)).kind).toBe(kind);
        expect(readPendingOrder(storage)).toEqual(attempt);
        expect(deps.removePurchased).not.toHaveBeenCalled();
    });

    it("does not rotate keys after 422 during recovery", async () => {
        const { storage, attempt, deps } = fixture();
        deps.send.mockRejectedValueOnce(422);
        expect((await submitPendingOrder(attempt, null, false, deps, storage)).kind).toBe("uncertain");
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("blocks resending under a different user or guest session", async () => {
        const { storage, attempt, deps } = fixture(7);
        for (const owner of [null, 8]) {
            expect((await submitPendingOrder(attempt, owner, false, deps, storage)).kind).toBe("blocked");
        }
        expect(deps.send).not.toHaveBeenCalled();
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("accepts the same authenticated owner, without expecting a guest token", async () => {
        const { storage, attempt, fresh, deps } = fixture(7);
        expect((await submitPendingOrder(attempt, 7, fresh, deps, storage)).kind).toBe("confirmed");
        expect(deps.send).toHaveBeenCalledExactlyOnceWith(attempt.payload, 7);
    });

    it("blocks an attempt whose in-memory data differs from the stored snapshot", async () => {
        const { storage, attempt, deps } = fixture();
        attempt.payload.customer_name = "Different customer";
        expect((await submitPendingOrder(attempt, null, false, deps, storage)).kind).toBe("blocked");
        expect(deps.send).not.toHaveBeenCalled();
    });

    it.each([
        null, undefined, {}, { ...response, id: "42" }, { ...response, id: 0 },
        { ...response, id: 1.5 }, { ...response, guest_token: null },
        { ...response, total_cents: MAX_MONEY_CENTS + 1 },
        { ...response, total_cents: "500" }, { ...response, currency: "USD" },
        { ...response, status: null }, { ...response, payment_status: "" },
        { ...response, status: "success" }, { ...response, payment_status: "unknown" },
        { ...response, guest_token: "invalid" },
    ])("preserves the pending request for a malformed success %j", async (malformed) => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.send.mockResolvedValueOnce(malformed);
        expect((await submitPendingOrder(attempt, null, fresh, deps, storage)).kind).toBe("uncertain");
        expect(deps.removePurchased).not.toHaveBeenCalled();
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("does not clear an authenticated order if the API unexpectedly returns a guest token", async () => {
        const { storage, attempt, fresh, deps } = fixture(7);
        deps.send.mockResolvedValueOnce(response);
        expect((await submitPendingOrder(attempt, 7, fresh, deps, storage)).kind).toBe("uncertain");
        expect(readPendingOrder(storage)).toEqual(attempt);
    });

    it("keeps the original attempt if cart cleanup fails after a valid response", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        deps.removePurchased.mockImplementationOnce(() => { throw new Error("storage"); });
        expect(await submitPendingOrder(attempt, null, fresh, deps, storage)).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: true });
        expect(readPendingOrder(storage)).toEqual(attempt);
        expect((await submitPendingOrder(attempt, null, false, deps, storage)).kind).toBe("confirmed");
        expect(readPendingOrder(storage)).toBeNull();
    });

    it("keeps the pending attempt if removing its key fails after confirmation", async () => {
        const { storage, attempt, fresh, deps } = fixture();
        storage.removeItem = () => { throw new Error("storage"); };
        expect(await submitPendingOrder(attempt, null, fresh, deps, storage)).toEqual({ kind: "confirmed", orderId: 42, cleanupPending: true });
        expect(readPendingOrder(storage)).toEqual(attempt);
    });
});
