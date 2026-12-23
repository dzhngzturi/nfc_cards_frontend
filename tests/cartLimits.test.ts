import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addToCart,
  getCart,
  removeFromCart,
  updateCartQuantity,
  type CartItem,
} from "../src/features/commerce/cart";
import type { OrderDraft } from "../src/features/commerce/types";
import { toOrderItemsPayload } from "../src/features/commerce/orderPayload";
import {
  CART_LIMIT_ERROR,
  MAX_CART_LINES,
  MAX_CUSTOMIZATION_LENGTH,
  MAX_QUANTITY,
} from "../src/features/commerce/validation";

const draft: OrderDraft = {
  product_id: 1,
  product_slug: "review",
  product_variant_id: null,
  quantity: 1,
  customization: {
    type: "review",
    data: {
      business_name: "Business",
      destination_url: "https://example.com",
      logo_url: "/storage/uploads/tmp/logo.webp",
      logo_path: "uploads/tmp/logo.webp",
      logo_upload_token: "a".repeat(64),
      logo_expires_at: "2000-01-01T10:00:00Z",
    },
  },
};
const makeItems = (count: number): CartItem[] =>
  Array.from({ length: count }, (_, i) => ({ ...draft, cart_item_id: String(i) }));

describe("cart storage limits", () => {
  let memory: Map<string, string>;
  beforeEach(() => {
    memory = new Map();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => memory.set(key, value),
      },
      dispatchEvent: vi.fn(() => true),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("allows exactly 50 lines and blocks the next addition without touching storage", () => {
    for (let i = 0; i < MAX_CART_LINES; i++) addToCart(draft);
    const before = memory.get("turitech_cart_v1");
    expect(getCart()).toHaveLength(MAX_CART_LINES);
    expect(() => addToCart(draft)).toThrow(CART_LIMIT_ERROR);
    expect(memory.get("turitech_cart_v1")).toBe(before);
  });

  it("preserves all 100 legacy lines and expired logo references", () => {
    const original = makeItems(100);
    memory.set("turitech_cart_v1", JSON.stringify(original));
    expect(getCart()).toEqual(original);
    expect(() => addToCart(draft)).toThrow(CART_LIMIT_ERROR);
    expect(getCart()).toEqual(original);
  });

  it("does not discard unseen legacy lines while removing or editing an item", () => {
    const original = makeItems(51);
    memory.set("turitech_cart_v1", JSON.stringify(original));
    updateCartQuantity("50", MAX_QUANTITY);
    expect(getCart()).toHaveLength(51);
    expect(getCart()[50]).toEqual({ ...original[50], quantity: MAX_QUANTITY });
    removeFromCart("50");
    expect(getCart()).toEqual(original.slice(0, 50));
    removeFromCart("49");
    addToCart(draft);
    expect(getCart()).toHaveLength(MAX_CART_LINES);
  });

  it.each([0, -1, 1.5, MAX_QUANTITY + 1, NaN, Infinity, "1"])(
    "rejects invalid quantity %s without modifying saved data", (quantity) => {
      const original = addToCart(draft);
      expect(() => updateCartQuantity(original.cart_item_id, quantity as number)).toThrow();
      expect(getCart()).toEqual([original]);
    },
  );

  it("keeps item identities even for identical products and customization", () => {
    const first = addToCart(draft);
    const second = addToCart(draft);
    expect(first.cart_item_id).not.toBe(second.cart_item_id);
    expect(getCart()).toEqual([first, second]);
  });
});

describe("cart order payload validation", () => {
  it("accepts exactly 50 rows without changing the existing payload format", () => {
    const payload = toOrderItemsPayload(makeItems(MAX_CART_LINES));
    expect(payload).toHaveLength(MAX_CART_LINES);
    expect(payload[0]).toMatchObject({ product_id: 1, quantity: 1 });
    expect(payload[0]).not.toHaveProperty("cart_item_id");
    expect(payload[0]).not.toHaveProperty("product_variant_id");
    expect(JSON.parse(payload[0].customization as string)).toMatchObject({ logo_upload_token: "a".repeat(64) });
  });

  it("rejects empty orders", () => {
    expect(() => toOrderItemsPayload([])).toThrow();
  });

  it("rejects more than 50 lines", () => {
    expect(() => toOrderItemsPayload(makeItems(MAX_CART_LINES + 1))).toThrow(CART_LIMIT_ERROR);
  });

  it("rejects repeated cart identifiers", () => {
    const items = makeItems(1);
    expect(() => toOrderItemsPayload([...items, ...items])).toThrow();
  });

  it.each([0, 1.5, MAX_QUANTITY + 1, NaN, Infinity, "2"])(
    "rejects invalid quantity %s", (quantity) => {
      expect(() => toOrderItemsPayload([{ ...makeItems(1)[0], quantity: quantity as number }])).toThrow();
    },
  );

  it.each([{ product_id: 0 }, { product_variant_id: 0 }, { product_slug: "" }, { cart_item_id: "" }, { customization: null }])(
    "rejects malformed item %j", (changes) => {
      expect(() => toOrderItemsPayload([{ ...makeItems(1)[0], ...changes } as CartItem])).toThrow();
    },
  );

  it("accepts exact serialized Unicode length but rejects one character beyond it", () => {
    const row: CartItem = {
      ...makeItems(1)[0],
      customization: { type: "review", data: { business_name: "", destination_url: "https://example.com" } },
    };
    const emptyLength = Array.from(toOrderItemsPayload([row])[0].customization as string).length;
    const sized = (length: number): CartItem => ({
      ...row,
      customization: { type: "review", data: { business_name: "😀".repeat(length), destination_url: "https://example.com" } },
    });
    const exact = sized(MAX_CUSTOMIZATION_LENGTH - emptyLength);
    expect(Array.from(toOrderItemsPayload([exact])[0].customization as string)).toHaveLength(MAX_CUSTOMIZATION_LENGTH);
    expect(() => toOrderItemsPayload([sized(MAX_CUSTOMIZATION_LENGTH - emptyLength + 1)])).toThrow();
  });
});
