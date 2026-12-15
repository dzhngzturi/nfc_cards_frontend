import { describe, expect, it } from "vitest";
import { toOrderItemsPayload } from "../src/features/commerce/orderPayload";
import type { CartItem } from "../src/features/commerce/cart";

const base = { cart_item_id: "test", product_id: 1, product_slug: "test", product_variant_id: 2, quantity: 1 };
const path = "uploads/tmp/logo.png";
const url = `/storage/${path}`;

describe("order media payload", () => {
  it("preserves relative NFC logo references", () => {
    const item: CartItem = { ...base, customization: { type: "nfc_card", data: { full_name: "Test", company: "Company", font_size_name: 22, font_size_company: 16, font_color: "white", back_logo_url: url, back_logo_path: path } } };
    const payload = toOrderItemsPayload([item])[0];
    expect(JSON.parse(payload.customization!)).toMatchObject({ backLogoUrl: url, backLogoPath: path });
  });
  it("preserves relative review logo references and destination", () => {
    const data = { business_name: "Test", destination_url: "https://example.com/review", logo_url: url, logo_path: path };
    const item: CartItem = { ...base, product_variant_id: null, customization: { type: "review", data } };
    expect(JSON.parse(toOrderItemsPayload([item])[0].customization!)).toEqual(data);
  });
});
