import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addToCart, getCart, updateCartQuantity, updateCartCustomization, removeFromCart, removePurchasedCartItems, type CartItem } from "../src/features/commerce/cart";
import type { OrderDraft } from "../src/features/commerce/types";

const draft: OrderDraft = { product_id: 1, product_slug: "card", product_variant_id: null, quantity: 1, customization: { type: "none", data: null } };

describe("purchased cart cleanup", () => {
    let memory: Map<string, string>;
    beforeEach(() => {
        memory = new Map();
        vi.stubGlobal("window", {
            localStorage: {
                getItem: (key: string) => memory.get(key) ?? null,
                setItem: (key: string, value: string) => { memory.set(key, value); },
            },
            dispatchEvent: vi.fn(() => true),
        });
    });
    afterEach(() => vi.unstubAllGlobals());

    it("removes unchanged purchased rows only", () => {
        const first = addToCart(draft);
        const second = addToCart(draft);
        const snapshot = getCart();
        const added = addToCart(draft);
        removePurchasedCartItems(snapshot);
        expect(getCart()).toEqual([added]);
        expect(getCart()).not.toContainEqual(first);
        expect(getCart()).not.toContainEqual(second);
    });

    it("preserves purchased rows changed after submission", () => {
        const first = addToCart(draft);
        const second = addToCart(draft);
        const snapshot = getCart();
        updateCartQuantity(first.cart_item_id, 3);
        updateCartCustomization(second.cart_item_id, { type: "review", data: { business_name: "New", destination_url: "https://example.com" } });
        const changed = getCart();
        removePurchasedCartItems(snapshot);
        expect(getCart()).toEqual(changed);
    });

    it("does not affect later items when the purchased item no longer exists", () => {
        const first = addToCart(draft);
        removeFromCart(first.cart_item_id);
        const later = addToCart(draft);
        removePurchasedCartItems([first]);
        expect(getCart()).toEqual([later]);
    });

    it("is idempotent and preserves newly added items on replay", () => {
        const snapshot: CartItem[] = [addToCart(draft)];
        removePurchasedCartItems(snapshot);
        const later = addToCart(draft);
        removePurchasedCartItems(snapshot);
        expect(getCart()).toEqual([later]);
    });

    it("throws instead of reporting successful cleanup when cart storage is corrupt", () => {
        const original = addToCart(draft);
        memory.set("turitech_cart_v1", "invalid-json");
        expect(() => removePurchasedCartItems([original])).toThrow();
        expect(memory.get("turitech_cart_v1")).toBe("invalid-json");
    });

    it("throws when storage cannot be read", () => {
        const original = addToCart(draft);
        vi.stubGlobal("window", { get localStorage() { throw new Error("blocked"); } });
        expect(() => removePurchasedCartItems([original])).toThrow();
    });
});
