import { describe, expect, it } from "vitest";
import { toOrderItemsPayload } from "../src/features/commerce/orderPayload";
import type { CartItem } from "../src/features/commerce/cart";

const base = {
  cart_item_id: "test",
  product_id: 1,
  product_slug: "test",
  product_variant_id: 2,
  quantity: 1,
};

const path = "uploads/tmp/logo.webp";
const url = `/storage/${path}`;
const token = "a".repeat(64);
const expiresAt = "2026-12-19T10:00:00Z";

const nfcData = {
  full_name: "Test",
  company: "Company",
  font_size_name: 22,
  font_size_company: 16,
  font_color: "white" as const,
};

const reviewData = {
  business_name: "Test",
  destination_url: "https://example.com/review",
};

describe("order media payload", () => {
  it("preserves relative NFC logo references", () => {
    const item: CartItem = {
      ...base,
      customization: {
        type: "nfc_card",
        data: {
          ...nfcData,
          back_logo_url: url,
          back_logo_path: path,
        },
      },
    };

    const payload = toOrderItemsPayload([item])[0];

    expect(JSON.parse(payload.customization!))
      .toMatchObject({
        backLogoUrl: url,
        backLogoPath: path,
      });
  });

  it("preserves relative review logo references and destination", () => {
    const data = {
      ...reviewData,
      logo_url: url,
      logo_path: path,
    };

    const item: CartItem = {
      ...base,
      product_variant_id: null,
      customization: {
        type: "review",
        data,
      },
    };

    expect(
      JSON.parse(
        toOrderItemsPayload([item])[0].customization!,
      ),
    ).toEqual(data);
  });

  it("includes the NFC logo upload token", () => {
    const item: CartItem = {
      ...base,
      customization: {
        type: "nfc_card",
        data: {
          ...nfcData,
          back_logo_url: url,
          back_logo_path: path,
          back_logo_upload_token: token,
          back_logo_expires_at: expiresAt,
        },
      },
    };

    const data = JSON.parse(
      toOrderItemsPayload([item])[0].customization!,
    );

    expect(data).toMatchObject({
      backLogoUrl: url,
      backLogoPath: path,
      backLogoUploadToken: token,
    });

    expect(data).not.toHaveProperty("back_logo_expires_at");
    expect(data).not.toHaveProperty("backLogoExpiresAt");
  });

  it("includes the review logo upload token", () => {
    const item: CartItem = {
      ...base,
      customization: {
        type: "review",
        data: {
          ...reviewData,
          logo_url: url,
          logo_path: path,
          logo_upload_token: token,
          logo_expires_at: expiresAt,
        },
      },
    };

    const data = JSON.parse(
      toOrderItemsPayload([item])[0].customization!,
    );

    expect(data).toEqual({
      ...reviewData,
      logo_url: url,
      logo_path: path,
      logo_upload_token: token,
    });
  });

  it("supports NFC customization without a logo", () => {
    const item: CartItem = {
      ...base,
      customization: {
        type: "nfc_card",
        data: nfcData,
      },
    };

    const data = JSON.parse(
      toOrderItemsPayload([item])[0].customization!,
    );

    expect(data).not.toHaveProperty("backLogoUrl");
    expect(data).not.toHaveProperty("backLogoPath");
    expect(data).not.toHaveProperty("backLogoUploadToken");
    expect(data.personName).toBe("Test");
    expect(data.companyName).toBe("Company");
  });

  it("supports review customization without a logo", () => {
    const item: CartItem = {
      ...base,
      customization: {
        type: "review",
        data: reviewData,
      },
    };

    expect(
      JSON.parse(
        toOrderItemsPayload([item])[0].customization!,
      ),
    ).toEqual(reviewData);
  });

  it("supports products without customization", () => {
    const item: CartItem = {
      ...base,
      customization: { type: "none", data: null },
    };

    expect(
      toOrderItemsPayload([item])[0].customization,
    ).toBeNull();
  });

  it("keeps upload tokens isolated between cart items", () => {
    const secondToken = "b".repeat(64);

    const items: CartItem[] = [
      {
        ...base,
        cart_item_id: "first",
        customization: {
          type: "review",
          data: {
            ...reviewData,
            logo_url: url,
            logo_path: path,
            logo_upload_token: token,
            logo_expires_at: expiresAt,
          },
        },
      },
      {
        ...base,
        cart_item_id: "second",
        customization: {
          type: "review",
          data: {
            ...reviewData,
            logo_url: "/storage/uploads/tmp/second.webp",
            logo_path: "uploads/tmp/second.webp",
            logo_upload_token: secondToken,
            logo_expires_at: expiresAt,
          },
        },
      },
    ];

    const payload = toOrderItemsPayload(items);

    expect(
      JSON.parse(payload[0].customization!)
        .logo_upload_token,
    ).toBe(token);

    expect(
      JSON.parse(payload[1].customization!)
        .logo_upload_token,
    ).toBe(secondToken);
  });
});