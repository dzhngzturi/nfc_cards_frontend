import type { CartItem } from "./cart";
import type { OrderDraft, ProductCustomization } from "./types";

// Match Laravel StoreOrderRequest.
export const MAX_CART_LINES = 50;
export const MAX_QUANTITY = 100;
export const MAX_CUSTOMIZATION_LENGTH = 5000;

export const CART_LIMIT_ERROR = `Количката може да съдържа най-много ${MAX_CART_LINES} реда. Премахни излишните артикули.`;

export function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export function isPositiveInteger(
    value: unknown,
): value is number {
    return (
        typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value > 0
    );
}

export function isValidQuantity(
    value: unknown,
): value is number {
    return isPositiveInteger(value) && value <= MAX_QUANTITY;
}

function isOptionalUploadToken(value: unknown): boolean {
    return (
        value === undefined ||
        (
            typeof value === "string" &&
            /^[a-f0-9]{64}$/.test(value)
        )
    );
}

function isOptionalExpirationDate(value: unknown): boolean {
    return (
        value === undefined ||
        (
            typeof value === "string" &&
            Number.isFinite(Date.parse(value))
        )
    );
}

export function isCustomization(
    value: unknown,
): value is ProductCustomization {
    if (!isRecord(value)) return false;

    if (value.type === "none") {
        return value.data === null;
    }

    if (!isRecord(value.data)) return false;

    const data = value.data;

    if (value.type === "nfc_card") {
        return (
            typeof data.full_name === "string" &&
            typeof data.company === "string" &&
            typeof data.font_size_name === "number" &&
            Number.isFinite(data.font_size_name) &&
            typeof data.font_size_company === "number" &&
            Number.isFinite(data.font_size_company) &&
            (data.font_color === "white" ||
                data.font_color === "black") &&
            (data.back_logo_url === undefined ||
                typeof data.back_logo_url === "string") &&
            (data.back_logo_path === undefined ||
                typeof data.back_logo_path === "string") &&
            isOptionalUploadToken(data.back_logo_upload_token) &&
            isOptionalExpirationDate(data.back_logo_expires_at)
        );
    }

    if (value.type === "review") {
        return (
            typeof data.business_name === "string" &&
            typeof data.destination_url === "string" &&
            (data.logo_url === undefined ||
                typeof data.logo_url === "string") &&
            (data.logo_path === undefined ||
                typeof data.logo_path === "string") &&
            isOptionalUploadToken(data.logo_upload_token) &&
            isOptionalExpirationDate(data.logo_expires_at)
        );
    }

    return false;
}

export function isOrderDraft(
    value: unknown,
): value is OrderDraft {
    if (!isRecord(value)) return false;

    return (
        isPositiveInteger(value.product_id) &&
        typeof value.product_slug === "string" &&
        value.product_slug.trim().length > 0 &&
        (value.product_variant_id === null ||
            isPositiveInteger(value.product_variant_id)) &&
        isValidQuantity(value.quantity) &&
        isCustomization(value.customization)
    );
}

export function isCartItem(value: unknown): value is CartItem {
    return isRecord(value) &&
        typeof value.cart_item_id === "string" &&
        value.cart_item_id.trim().length > 0 &&
        isOrderDraft(value);
}

export function getCartItemsError(items: readonly unknown[]): string | null {
    if (items.length === 0) return "Количката е празна.";
    if (items.length > MAX_CART_LINES) return CART_LIMIT_ERROR;

    const seen = new Set<string>();
    for (const item of items) {
        if (!isCartItem(item) || seen.has(item.cart_item_id)) {
            return "Количката съдържа невалидни или дублирани артикули.";
        }
        seen.add(item.cart_item_id);
    }

    return null;
}
