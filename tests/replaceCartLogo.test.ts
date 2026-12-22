import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    getCart,
    updateCartCustomization,
    type CartItem,
} from "../src/features/commerce/cart";

import { uploadTemporaryLogo } from "../src/features/commerce/uploadTemporaryLogo";
import { replaceCartLogo } from "../src/features/commerce/replaceCartLogo";

vi.mock("../src/features/commerce/cart");
vi.mock("../src/features/commerce/uploadTemporaryLogo");

const logo = {
    url: "/storage/uploads/tmp/new.webp",
    path: "uploads/tmp/new.webp",
    upload_token: "b".repeat(64),
    expires_at: "2026-12-19T10:00:00Z",
};

const base = {
    cart_item_id: "item-1",
    product_id: 1,
    product_slug: "test-product",
    product_variant_id: 2,
    quantity: 3,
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
    back_logo_expires_at: "2026-12-17T10:00:00Z",
};

const reviewData = {
    business_name: "Test Business",
    destination_url: "https://example.com/review",
    logo_url: "/storage/uploads/tmp/old.webp",
    logo_path: "uploads/tmp/old.webp",
    logo_upload_token: "a".repeat(64),
    logo_expires_at: "2026-12-17T10:00:00Z",
};

function nfcItem(): CartItem {
    return {
        ...base,
        customization: {
            type: "nfc_card",
            data: { ...nfcData },
        },
    };
}

function reviewItem(): CartItem {
    return {
        ...base,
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

describe("replaceCartLogo", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        vi.mocked(uploadTemporaryLogo)
            .mockResolvedValue(logo);
    });

    it("replaces NFC logo without changing personalization", async () => {
        vi.mocked(getCart).mockReturnValue([nfcItem()]);

        const file = createFile();

        await replaceCartLogo("item-1", file);

        expect(uploadTemporaryLogo)
            .toHaveBeenCalledWith(file);

        expect(updateCartCustomization)
            .toHaveBeenCalledExactlyOnceWith("item-1", {
                type: "nfc_card",
                data: {
                    ...nfcData,
                    back_logo_url: logo.url,
                    back_logo_path: logo.path,
                    back_logo_upload_token: logo.upload_token,
                    back_logo_expires_at: logo.expires_at,
                },
            });
    });

    it("replaces review logo without changing business data", async () => {
        vi.mocked(getCart).mockReturnValue([reviewItem()]);

        await replaceCartLogo("item-1", createFile());

        expect(updateCartCustomization)
            .toHaveBeenCalledExactlyOnceWith("item-1", {
                type: "review",
                data: {
                    ...reviewData,
                    logo_url: logo.url,
                    logo_path: logo.path,
                    logo_upload_token: logo.upload_token,
                    logo_expires_at: logo.expires_at,
                },
            });
    });

    it("updates only the selected cart item", async () => {
        const second: CartItem = {
            ...reviewItem(),
            cart_item_id: "item-2",
        };

        vi.mocked(getCart).mockReturnValue([
            nfcItem(),
            second,
        ]);

        await replaceCartLogo("item-2", createFile());

        expect(updateCartCustomization)
            .toHaveBeenCalledTimes(1);

        expect(updateCartCustomization)
            .toHaveBeenCalledWith(
                "item-2",
                expect.objectContaining({
                    type: "review",
                }),
            );
    });

    it("does not update customization if upload fails", async () => {
        vi.mocked(getCart).mockReturnValue([nfcItem()]);

        vi.mocked(uploadTemporaryLogo)
            .mockRejectedValue(new Error("Upload failed"));

        await expect(
            replaceCartLogo("item-1", createFile()),
        ).rejects.toThrow("Upload failed");

        expect(updateCartCustomization)
            .not.toHaveBeenCalled();
    });

    it("does not update a removed cart item", async () => {
        vi.mocked(getCart).mockReturnValue([]);

        await replaceCartLogo("item-1", createFile());

        expect(updateCartCustomization)
            .not.toHaveBeenCalled();
    });

    it("does not update products without customization", async () => {
        const item: CartItem = {
            ...base,
            customization: {
                type: "none",
                data: null,
            },
        };

        vi.mocked(getCart).mockReturnValue([item]);

        await replaceCartLogo("item-1", createFile());

        expect(updateCartCustomization)
            .not.toHaveBeenCalled();
    });

    it("uses the latest customization after upload", async () => {
        const item = nfcItem();

        if (item.customization.type !== "nfc_card") {
            throw new Error("Invalid test fixture");
        }

        item.customization.data.full_name = "Updated Name";

        vi.mocked(getCart).mockReturnValue([item]);

        await replaceCartLogo("item-1", createFile());

        expect(updateCartCustomization)
            .toHaveBeenCalledWith("item-1", {
                type: "nfc_card",
                data: {
                    ...nfcData,
                    full_name: "Updated Name",
                    back_logo_url: logo.url,
                    back_logo_path: logo.path,
                    back_logo_upload_token: logo.upload_token,
                    back_logo_expires_at: logo.expires_at,
                },
            });
    });
});