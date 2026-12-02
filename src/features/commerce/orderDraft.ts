
import type { OrderDraft } from "./types";

const STORAGE_KEY = "turitech_order_draft_v1";

function isOrderDraft(value: unknown): value is OrderDraft {
    if (!value || typeof value !== "object") return false;

    const draft = value as Partial<OrderDraft>;

    return (
        typeof draft.product_id === "number" &&
        Number.isInteger(draft.product_id) &&
        draft.product_id > 0 &&
        typeof draft.product_slug === "string" &&
        draft.product_slug.length > 0 &&
        (draft.product_variant_id === null ||
            (typeof draft.product_variant_id === "number" &&
                Number.isInteger(draft.product_variant_id) &&
                draft.product_variant_id > 0)) &&
        typeof draft.quantity === "number" &&
        Number.isInteger(draft.quantity) &&
        draft.quantity >= 1 &&
        draft.quantity <= 100 &&
        !!draft.customization &&
        ["none", "nfc_card", "review"].includes(
            draft.customization.type,
        )
    );
}

export function saveOrderDraft(draft: OrderDraft): void {
    if (!isOrderDraft(draft)) {
        throw new Error("Invalid order draft");
    }

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

export function getOrderDraft(): OrderDraft | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);

        if (!raw) return null;

        const parsed: unknown = JSON.parse(raw);

        return isOrderDraft(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

export function clearOrderDraft(): void {
    sessionStorage.removeItem(STORAGE_KEY);
}

export function getOrderDraftForProduct(
    productSlug: string,
): OrderDraft | null {
    const draft = getOrderDraft();

    if (!draft || draft.product_slug !== productSlug) {
        return null;
    }

    return draft;
}
