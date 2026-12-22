import { describe, expect, it } from "vitest";
import type { ProductCustomization } from "../src/features/commerce/types";
import {
    getTemporaryUploadStatus,
    hasTemporaryUploadIssue,
    getTemporaryUploadError,
} from "../src/features/commerce/temporaryUploads";

const now = Date.parse("2026-12-18T10:00:00Z");
const token = "a".repeat(64);
const path = "uploads/tmp/logo.webp";
const url = `/storage/${path}`;
const expiresAt = "2026-12-19T10:00:00Z";

const reviewData = {
    business_name: "Test Business",
    destination_url: "https://example.com/review",
};

const validLogo = {
    logo_url: url,
    logo_path: path,
    logo_upload_token: token,
    logo_expires_at: expiresAt,
};

function review(
    logo: Partial<typeof validLogo> = {},
): ProductCustomization {
    return {
        type: "review",
        data: { ...reviewData, ...logo },
    };
}

describe("temporary uploads", () => {
    it("allows products without customization", () => {
        expect(
            getTemporaryUploadStatus({ type: "none", data: null }, now,),
        ).toBe("none");
    });

    it("allows review products without a logo", () => {
        expect(getTemporaryUploadStatus(review(), now))
            .toBe("none");
    });

    it("accepts a valid review logo", () => {
        expect(
            getTemporaryUploadStatus(review(validLogo), now),
        ).toBe("valid");
    });

    it("accepts a valid NFC logo", () => {
        const customization: ProductCustomization = {
            type: "nfc_card",
            data: {
                full_name: "Test",
                company: "Company",
                font_size_name: 22,
                font_size_company: 16,
                font_color: "white",
                back_logo_url: url,
                back_logo_path: path,
                back_logo_upload_token: token,
                back_logo_expires_at: expiresAt,
            },
        };

        expect(getTemporaryUploadStatus(customization, now))
            .toBe("valid");
    });

    it("rejects an expired logo", () => {
        const customization = review({
            ...validLogo,
            logo_expires_at: "2026-12-18T09:00:00Z",
        });

        expect(getTemporaryUploadStatus(customization, now))
            .toBe("expired");
    });

    it("expires exactly at the expiration time", () => {
        expect(
            getTemporaryUploadStatus(
                review(validLogo),
                Date.parse(expiresAt),
            ),
        ).toBe("expired");
    });

    it("rejects a missing token", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_upload_token: undefined,
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects an invalid token", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_upload_token: "invalid-token",
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects a missing expiration date", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_expires_at: undefined,
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects an invalid expiration date", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_expires_at: "invalid-date",
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects a permanent order image", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_path: "orders/1/logos/logo.webp",
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects a legacy PNG temporary path", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_path: "uploads/tmp/logo.png",
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("rejects path traversal", () => {
        expect(
            getTemporaryUploadStatus(
                review({
                    ...validLogo,
                    logo_path: "uploads/tmp/../logo.webp",
                }),
                now,
            ),
        ).toBe("invalid");
    });

    it("detects temporary upload issues", () => {
        expect(
            hasTemporaryUploadIssue(review(validLogo), now),
        ).toBe(false);

        expect(
            hasTemporaryUploadIssue(review(), now),
        ).toBe(false);

        expect(
            hasTemporaryUploadIssue(
                review({ logo_path: path }),
                now,
            ),
        ).toBe(true);

        expect(
            hasTemporaryUploadIssue(
                review(validLogo),
                Date.parse(expiresAt),
            ),
        ).toBe(true);
    });

    it("returns an error message for expired logos", () => {
        expect(
            getTemporaryUploadError(
                review(validLogo),
                Date.parse(expiresAt),
            ),
        ).toBe(
            "Валидността на логото е изтекла. Качи го отново.",
        );
    });

    it("returns an error message for invalid logos", () => {
        expect(
            getTemporaryUploadError(
                review({ logo_path: path }),
                now,
            ),
        ).toBe(
            "Логото вече не е валидно. Качи го отново.",
        );
    });

    it("returns no error for valid logos", () => {
        expect(
            getTemporaryUploadError(review(validLogo), now),
        ).toBeNull();
    });
});