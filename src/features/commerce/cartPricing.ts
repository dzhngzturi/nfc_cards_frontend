
import type { Product } from "@/api/products";
import type { CartItem } from "./cart";
import { isValidQuantity } from "./validation";

export function resolveCartRows(
    items: CartItem[],
    products: Product[],
) {
    return items.map((item) => {
        const product = products.find(
            (p) =>
                p.id === item.product_id &&
                p.slug === item.product_slug,
        );

        const variant =
            item.product_variant_id === null
                ? null
                : (product?.variants?.find(
                    (v) => v.id === item.product_variant_id,
                ) ?? null);

        const validProduct =
            !!product &&
            (item.product_variant_id === null
                ? !product.variants?.length
                : !!variant);

        const price =
            variant?.price_cents ?? product?.price_cents;

        const valid =
            validProduct &&
            typeof price === "number" &&
            Number.isSafeInteger(price) &&
            price >= 0 &&
            isValidQuantity(item.quantity);

        const unitPrice =
            valid && price !== undefined ? price : null;

        return {
            item,
            product,
            variant,
            valid,
            unitPrice,
            lineTotal:
                unitPrice !== null
                    ? unitPrice * item.quantity
                    : null,
        };
    });
}

export type CartPricingRow = ReturnType<
    typeof resolveCartRows
>[number];

export function calculateCartTotal(
    rows: CartPricingRow[],
): number {
    return rows.reduce(
        (sum, row) => sum + (row.lineTotal ?? 0),
        0,
    );
}

export function areCartRowsValid(
    rows: CartPricingRow[],
): boolean {
    return (
        rows.length > 0 &&
        rows.every((row) => row.valid)
    );
}

export function calculateCartQuantity(
    items: CartItem[],
): number {
    return items.reduce(
        (sum, item) => sum + item.quantity,
        0,
    );
}
