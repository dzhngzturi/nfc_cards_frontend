import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    addToCart,
    getCart,
    updateCartCustomization,
} from "../src/features/commerce/cart";

import type {
    OrderDraft,
    ProductCustomization,
} from "../src/features/commerce/types";

import { replaceCartLogo } from "../src/features/commerce/replaceCartLogo";
import { uploadTemporaryLogo } from "../src/features/commerce/uploadTemporaryLogo";
import { getTemporaryUploadStatus } from "../src/features/commerce/temporaryUploads";

vi.mock("../src/features/commerce/uploadTemporaryLogo");

const logo = {
    url: "/storage/uploads/tmp/new.webp",
    path: "uploads/tmp/new.webp",
    upload_token: "b".repeat(64),
    expires_at: "2099-12-19T10:00:00Z",
};

const nfcData = {
    full_name: "Test Name",
    company: "Test Company",
    font_size_name: 22,
    font_size_company: 16,
    font_color: "white" as const,
    back_logo_url: "/storage/uploads/tmp/old.webp",
    back_logo_path: "uploads/tmp/old.webp",
    back_logo_upload_token: "a".repeat(64),
    back_logo_expires_at: "2000-01-01T10:00:00Z",
};

const reviewData = {
    business_name: "Test Business",
    destination_url: "https://example.com/review",
    logo_url: "/storage/uploads/tmp/old.webp",
    logo_path: "uploads/tmp/old.webp",
    logo_upload_token: "a".repeat(64),
    logo_expires_at: "2000-01-01T10:00:00Z",
};

function nfcDraft(): OrderDraft {
    return {
        product_id: 1,
        product_slug: "nfc-card",
        product_variant_id: 2,
        quantity: 3,
        customization: {
            type: "nfc_card",
            data: { ...nfcData },
        },
    };
}

function reviewDraft(): OrderDraft {
    return {
        product_id: 2,
        product_slug: "review-card",
        product_variant_id: null,
        quantity: 2,
        customization: {
            type: "review",
            data: { ...reviewData },
        },
    };
}

function createFile(): File {
    return new File(["image"], "logo.png", {
        type: "image/png",
    });
}

describe("cart persistence", () => {
    let memory: Map<string, string>;
    const dispatchEvent = vi.fn(() => true);

    beforeEach(() => {
        vi.resetAllMocks();

        memory = new Map<string, string>();

        vi.stubGlobal("window", {
            localStorage: {
                getItem: (key: string) =>
                    memory.get(key) ?? null,

                setItem: (key: string, value: string) =>
                    memory.set(key, value),

                removeItem: (key: string) =>
                    memory.delete(key),

                clear: () => memory.clear(),
            },
            dispatchEvent,
        });

        vi.mocked(uploadTemporaryLogo)
            .mockResolvedValue(logo);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("persists NFC customization in storage", () => {
        const item = addToCart(nfcDraft());

        expect(getCart()).toEqual([item]);

        expect(
            memory.has("turitech_cart_v1"),
        ).toBe(true);
    });

    it("persists review customization in storage", () => {
        const item = addToCart(reviewDraft());

        expect(getCart()).toEqual([item]);
    });

    it("preserves expired logos for replacement", () => {
        const item = addToCart(nfcDraft());

        const stored = getCart()[0];

        expect(stored).toEqual(item);

        expect(
            getTemporaryUploadStatus(stored.customization),
        ).toBe("expired");
    });

    it("replaces NFC logo and preserves all other data", async () => {
        const item = addToCart(nfcDraft());

        await replaceCartLogo(
            item.cart_item_id,
            createFile(),
        );

        expect(getCart()).toEqual([
            {
                ...item,
                customization: {
                    type: "nfc_card",
                    data: {
                        ...nfcData,
                        back_logo_url: logo.url,
                        back_logo_path: logo.path,
                        back_logo_upload_token: logo.upload_token,
                        back_logo_expires_at: logo.expires_at,
                    },
                },
            },
        ]);
    });

    it("replaces review logo and preserves all other data", async () => {
        const item = addToCart(reviewDraft());

        await replaceCartLogo(
            item.cart_item_id,
            createFile(),
        );

        expect(getCart()).toEqual([
            {
                ...item,
                customization: {
                    type: "review",
                    data: {
                        ...reviewData,
                        logo_url: logo.url,
                        logo_path: logo.path,
                        logo_upload_token: logo.upload_token,
                        logo_expires_at: logo.expires_at,
                    },
                },
            },
        ]);
    });

    it("preserves other cart items", async () => {
        const first = addToCart(nfcDraft());
        const second = addToCart(reviewDraft());

        await replaceCartLogo(
            first.cart_item_id,
            createFile(),
        );

        expect(getCart()).toHaveLength(2);
        expect(getCart()[1]).toEqual(second);
    });

    it("preserves cart when upload fails", async () => {
        const item = addToCart(nfcDraft());
        const before = getCart();

        vi.mocked(uploadTemporaryLogo)
            .mockRejectedValue(new Error("Upload failed"));

        await expect(
            replaceCartLogo(
                item.cart_item_id,
                createFile(),
            ),
        ).rejects.toThrow("Upload failed");

        expect(getCart()).toEqual(before);
    });

    it("rejects invalid customization without changing storage", () => {
        const item = addToCart(nfcDraft());
        const before = getCart();

        const invalid: ProductCustomization = {
            type: "nfc_card",
            data: {
                ...nfcData,
                back_logo_upload_token: "invalid-token",
            },
        };

        expect(() =>
            updateCartCustomization(
                item.cart_item_id,
                invalid,
            ),
        ).toThrow("Невалидна персонализация.");

        expect(getCart()).toEqual(before);
    });

    it("marks the replacement logo as valid", async () => {
        const item = addToCart(reviewDraft());

        await replaceCartLogo(
            item.cart_item_id,
            createFile(),
        );

        expect(
            getTemporaryUploadStatus(
                getCart()[0].customization,
            ),
        ).toBe("valid");
    });

    it("dispatches cart change event after replacement", async () => {
        const item = addToCart(nfcDraft());

        dispatchEvent.mockClear();

        await replaceCartLogo(
            item.cart_item_id,
            createFile(),
        );

        expect(dispatchEvent).toHaveBeenCalledTimes(1);

        expect(dispatchEvent).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "turitech:cart-changed",
            }),
        );
    });
});