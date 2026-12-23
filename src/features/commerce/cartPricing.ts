import type { Product } from "@/api/products";
import type { CartItem } from "./cart";
import { MAX_MONEY_CENTS, isValidMoneyCents } from "../../utils/money";
import {
    getCartItemsError,
    isCartItem,
    isValidQuantity,
    MAX_QUANTITY,
} from "./validation";
import { getOrderCustomizationError } from "./orderPayload";

export const LINE_TOTAL_ERROR =
    "Стойността на този артикул надвишава допустимия лимит. Намали количеството.";
export const CART_TOTAL_ERROR =
    "Общата стойност на поръчката надвишава допустимия лимит. Намали количествата или премахни артикули.";

export function resolveCartRows(
    items: CartItem[],
    products: Product[],
) {
    return items.map((item) => {
        const product = products.find(
            (p) => p.id === item.product_id && p.slug === item.product_slug,
        );
        const variants = product?.variants;
        const variant = item.product_variant_id === null || !Array.isArray(variants)
            ? null
            : variants.find((v) => v.id === item.product_variant_id) ?? null;

        const validProduct = !!product && Array.isArray(variants) &&
            (item.product_variant_id === null ? variants.length === 0 : variant !== null);

        // A selected variant must supply its own price, never the base price.
        const price = item.product_variant_id === null
            ? product?.price_cents
            : variant?.price_cents;
        const unitPrice = validProduct && isValidMoneyCents(price) ? price : null;

        let issue: string | null = null;
        if (!isValidQuantity(item.quantity)) {
            issue = `Количеството трябва да бъде между 1 и ${MAX_QUANTITY}.`;
        } else if (!isCartItem(item)) {
            issue = "Невалидни данни за артикула.";
        } else if (!validProduct) {
            issue = "Продуктът или избраният вариант вече не е наличен.";
        } else if (unitPrice === null) {
            issue = "Невалидна или липсваща цена за артикула.";
        } else if (unitPrice > Math.floor(MAX_MONEY_CENTS / item.quantity)) {
            issue = LINE_TOTAL_ERROR;
        } else {
            issue = getOrderCustomizationError(item);
        }

        return {
            item,
            product,
            variant,
            valid: issue === null,
            issue,
            unitPrice,
            lineTotal: issue === null && unitPrice !== null
                ? unitPrice * item.quantity
                : null,
        };
    });
}

export type CartPricingRow = ReturnType<typeof resolveCartRows>[number];

export function summarizeCartPricing(
    rows: CartPricingRow[],
): { total: number | null; error: string | null } {
    const itemsError = getCartItemsError(rows.map((row) => row.item));
    if (itemsError) return { total: null, error: itemsError };

    let total = 0;
    for (const row of rows) {
        if (!row.valid || !isValidMoneyCents(row.lineTotal)) {
            return { total: null, error: row.issue ?? "Количката съдържа невалиден артикул." };
        }
        // Check before adding to mirror Laravel's unsigned INT money limit.
        if (row.lineTotal > MAX_MONEY_CENTS - total) {
            return { total: null, error: CART_TOTAL_ERROR };
        }
        total += row.lineTotal;
    }

    return { total, error: null };
}

export function calculateCartTotal(rows: CartPricingRow[]): number | null {
    return summarizeCartPricing(rows).total;
}

export function areCartRowsValid(rows: CartPricingRow[]): boolean {
    return summarizeCartPricing(rows).error === null;
}

export function calculateCartQuantity(items: CartItem[]): number {
    return items.reduce((sum, item) => sum + item.quantity, 0);
}
