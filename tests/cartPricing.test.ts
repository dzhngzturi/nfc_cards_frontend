import { describe, expect, it } from "vitest";
import type { Product, Variant } from "../src/api/products";
import type { CartItem } from "../src/features/commerce/cart";
import {
  areCartRowsValid,
  calculateCartTotal,
  calculateCartQuantity,
  CART_TOTAL_ERROR,
  LINE_TOTAL_ERROR,
  resolveCartRows,
  summarizeCartPricing,
} from "../src/features/commerce/cartPricing";
import { MAX_MONEY_CENTS } from "../src/utils/money";
import { CART_LIMIT_ERROR, MAX_CART_LINES, MAX_QUANTITY } from "../src/features/commerce/validation";

const product = (price: unknown = 100, variants: Variant[] = []): Product => ({
  id: 1,
  slug: "card",
  name: "Card",
  description: null,
  type: "nfc_card",
  price_cents: price as number,
  category_id: null,
  category: null,
  variants,
});

const variant = (price: unknown = 200): Variant => ({
  id: 3,
  slug: "black",
  name: "Black",
  price_cents: price as number,
  is_custom_design: false,
  images: null,
});

const item = (overrides: Partial<CartItem> = {}): CartItem => ({
  cart_item_id: "one",
  product_id: 1,
  product_slug: "card",
  product_variant_id: null,
  quantity: 1,
  customization: { type: "none", data: null },
  ...overrides,
});

describe("cart pricing", () => {
  it("uses integer cents and the current base product price", () => {
    const rows = resolveCartRows([item({ quantity: 3 })], [product(199)]);
    expect(rows[0]).toMatchObject({ valid: true, unitPrice: 199, lineTotal: 597, issue: null });
    expect(summarizeCartPricing(rows)).toEqual({ total: 597, error: null });
    expect(calculateCartQuantity(rows.map((row) => row.item))).toBe(3);
  });

  it("uses the selected variant rather than the base price", () => {
    const rows = resolveCartRows([item({ product_variant_id: 3, quantity: 2 })], [product(100, [variant(250)])]);
    expect(rows[0]).toMatchObject({ valid: true, unitPrice: 250, lineTotal: 500 });
  });

  it("supports a free variant when a base price is nonzero", () => {
    const rows = resolveCartRows([item({ product_variant_id: 3 })], [product(100, [variant(0)])]);
    expect(calculateCartTotal(rows)).toBe(0);
    expect(areCartRowsValid(rows)).toBe(true);
  });

  it("supports a free product at the maximum quantity", () => {
    const rows = resolveCartRows([item({ quantity: MAX_QUANTITY })], [product(0)]);
    expect(summarizeCartPricing(rows)).toEqual({ total: 0, error: null });
  });

  it.each([null, undefined, -1, 0.5, "100", NaN, Infinity, MAX_MONEY_CENTS + 1, Number.MAX_SAFE_INTEGER])(
    "rejects invalid base price %s", (price) => {
      const rows = resolveCartRows([item()], [{ ...product(), price_cents: price as number }]);
      expect(rows[0]).toMatchObject({ valid: false, unitPrice: null, lineTotal: null });
      expect(calculateCartTotal(rows)).toBeNull();
      expect(areCartRowsValid(rows)).toBe(false);
    },
  );

  it.each([null, undefined, -1, 0.5, "100", NaN, Infinity, MAX_MONEY_CENTS + 1])(
    "rejects variant price %s without falling back to the product price", (price) => {
      // Assign directly so undefined is not replaced by a default parameter.
      const badVariant = { ...variant(), price_cents: price as number };
      const rows = resolveCartRows([item({ product_variant_id: 3 })], [product(100, [badVariant])]);
      expect(rows[0]).toMatchObject({ valid: false, unitPrice: null, lineTotal: null });
      expect(calculateCartTotal(rows)).toBeNull();
    },
  );

  it.each([
    { product_id: 2 },
    { product_slug: "other" },
    { product_variant_id: 999 },
    { product_variant_id: null },
  ])("rejects unavailable product/variant or missing required variant: %j", (overrides) => {
    const rows = resolveCartRows([item(overrides)], [product(100, [variant()])]);
    expect(rows[0].valid).toBe(false);
    expect(calculateCartTotal(rows)).toBeNull();
  });

  it("rejects a product missing the variants array", () => {
    const rows = resolveCartRows([item()], [{ ...product(), variants: undefined } as unknown as Product]);
    expect(rows[0].valid).toBe(false);
  });

  it("rejects a variant belonging to a different product", () => {
    const rows = resolveCartRows([item({ product_variant_id: 3 })], [
      product(),
      { ...product(100, [variant()]), id: 2, slug: "other" },
    ]);
    expect(rows[0].valid).toBe(false);
  });

  it.each([0, -1, 1.5, MAX_QUANTITY + 1, NaN, Infinity, "1"])(
    "rejects invalid quantity %s", (quantity) => {
      const rows = resolveCartRows([item({ quantity: quantity as number })], [product()]);
      expect(rows[0].valid).toBe(false);
      expect(rows[0].lineTotal).toBeNull();
    },
  );

  it("accepts exactly the maximum line amount", () => {
    const rows = resolveCartRows([item({ quantity: 5 })], [product(MAX_MONEY_CENTS / 5)]);
    expect(calculateCartTotal(rows)).toBe(MAX_MONEY_CENTS);
  });

  it("rejects multiplication exceeding the maximum line amount", () => {
    const rows = resolveCartRows([item({ quantity: 2 })], [product(Math.floor(MAX_MONEY_CENTS / 2) + 1)]);
    expect(rows[0]).toMatchObject({ valid: false, lineTotal: null, issue: LINE_TOTAL_ERROR });
    expect(areCartRowsValid(rows)).toBe(false);
  });

  it("accepts a total exactly at the maximum", () => {
    const rows = resolveCartRows([item(), item({ cart_item_id: "two", product_id: 2, product_slug: "other" })], [
      product(MAX_MONEY_CENTS - 1),
      { ...product(1), id: 2, slug: "other" },
    ]);
    expect(calculateCartTotal(rows)).toBe(MAX_MONEY_CENTS);
  });

  it("rejects total overflow even when every line is valid", () => {
    const rows = resolveCartRows([item(), item({ cart_item_id: "two", product_id: 2, product_slug: "other" })], [
      product(MAX_MONEY_CENTS),
      { ...product(1), id: 2, slug: "other" },
    ]);
    expect(rows.every((row) => row.valid)).toBe(true);
    expect(summarizeCartPricing(rows)).toEqual({ total: null, error: CART_TOTAL_ERROR });
  });

  it("never displays a partial total for an invalid cart", () => {
    const rows = resolveCartRows([item(), item({ cart_item_id: "two", product_id: 2 })], [product(500)]);
    expect(calculateCartTotal(rows)).toBeNull();
  });

  it("rejects empty carts", () => {
    expect(areCartRowsValid([])).toBe(false);
    expect(calculateCartTotal([])).toBeNull();
  });

  it("accepts 50 independently personalized rows", () => {
    const items = Array.from({ length: MAX_CART_LINES }, (_, i) => item({ cart_item_id: String(i), quantity: MAX_QUANTITY }));
    expect(calculateCartTotal(resolveCartRows(items, [product(1)]))).toBe(MAX_CART_LINES * MAX_QUANTITY);
  });

  it("rejects 51 individually valid cart rows", () => {
    const items = Array.from({ length: MAX_CART_LINES + 1 }, (_, i) => item({ cart_item_id: String(i) }));
    expect(summarizeCartPricing(resolveCartRows(items, [product()]))).toEqual({ total: null, error: CART_LIMIT_ERROR });
  });

  it("rejects duplicate cart identifiers", () => {
    expect(areCartRowsValid(resolveCartRows([item(), item()], [product()]))).toBe(false);
  });

  it("rejects oversized serialized personalization before checkout", () => {
    const items = [item({ customization: { type: "review", data: { business_name: "a".repeat(5000), destination_url: "https://example.com" } } })];
    expect(calculateCartTotal(resolveCartRows(items, [product()]))).toBeNull();
  });
});
