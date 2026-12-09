
import type { OrderDraft } from "./types";
import { isOrderDraft } from "./validation";

const STORAGE_KEY = "turitech_order_draft_v1";

export function saveOrderDraft(draft: OrderDraft): void {
    if (!isOrderDraft(draft)) {
        throw new Error("Invalid order draft");
    }

    sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(draft),
    );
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
