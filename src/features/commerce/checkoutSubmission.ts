import type { CreateOrderPayload } from "../../api/orders";
import type { CartItem } from "./cart";
import { clearPendingOrder, readPendingOrder, type PendingOrder } from "./orderIdempotency";
import { isPositiveInteger, isRecord } from "./validation";
import { isValidMoneyCents } from "../../utils/money";
import { isGuestOrderToken, saveGuestOrderReceipt } from "./orderReceipt";
import { isOrderStatus, isPaymentStatus } from "./orderStatus";

type OrderStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Dependencies = {
    send: (payload: CreateOrderPayload, ownerId: number | null) => Promise<unknown>;
    removePurchased: (cart: CartItem[]) => void;
    statusOf: (error: unknown) => number | undefined;
    validationMessage: (error: unknown) => string;
};

export type CheckoutResult =
    | { kind: "confirmed"; orderId: number; cleanupPending: boolean }
    | { kind: "rejected" | "uncertain" | "conflict" | "rateLimited" | "blocked"; message: string };

// Module-level lock also covers leaving and reopening checkout while an
// earlier component instance still has a request in flight in this tab.
const activeSubmissions = new Set<string>();

export const UNCERTAIN_ORDER_MESSAGE = "Не получихме сигурно потвърждение. Поръчката може да е записана. Възстанови същата заявка, без да променяш данните.";

export function sameCartSnapshot(current: CartItem[], original: CartItem[]): boolean {
    return JSON.stringify(current) === JSON.stringify(original);
}

function confirmedOrderId(response: unknown, ownerId: number | null): number | null {
    if (!isRecord(response) || !isPositiveInteger(response.id) ||
        response.currency !== "EUR" || !isValidMoneyCents(response.total_cents) ||
        !isOrderStatus(response.status) || !isPaymentStatus(response.payment_status)) return null;
    // An authenticated request must not be silently treated as a guest.
    if (ownerId === null ? !isGuestOrderToken(response.guest_token)
        : response.guest_token !== null) return null;
    return response.id;
}

// For recovery, never build a new body from current form/catalog/cart data.
export async function submitPendingOrder(
    attempt: PendingOrder,
    ownerId: number | null,
    fresh: boolean,
    deps: Dependencies,
    storage: OrderStorage = sessionStorage,
): Promise<CheckoutResult> {
    let current;
    try {
        current = readPendingOrder(storage);
    } catch {
        return { kind: "blocked", message: "Не можем безопасно да прочетем заявката. Свържи се с нас." };
    }
    if (current?.kind !== "pending" ||
        JSON.stringify(current) !== JSON.stringify(attempt) ||
        current.ownerId !== ownerId) {
        return { kind: "blocked", message: "Заявката или потребителската сесия е променена. Възстанови първоначалната сесия." };
    }

    const key = current.payload.idempotency_key;
    if (activeSubmissions.has(key)) {
        return { kind: "blocked", message: "Предишният опит още се обработва. Изчакай преди повторно изпращане." };
    }
    activeSubmissions.add(key);
    try {
        return await executeOrder(current, fresh, deps, storage);
    } finally {
        activeSubmissions.delete(key);
    }
}

async function executeOrder(
    current: PendingOrder,
    fresh: boolean,
    deps: Dependencies,
    storage: OrderStorage,
): Promise<CheckoutResult> {
    let response: unknown;
    try {
        response = await deps.send(current.payload, current.ownerId);
    } catch (error) {
        const status = deps.statusOf(error);
        const key = current.payload.idempotency_key;
        // A first, unambiguous Laravel 422 is a rejected creation. Once
        // delivery was uncertain, a subsequent rejection cannot prove that
        // an earlier in-flight request did not commit.
        if (status === 422 && fresh) {
            try {
                if (clearPendingOrder(key, storage)) {
                    return { kind: "rejected", message: deps.validationMessage(error) };
                }
            } catch { /* retain recovery state if storage cleanup failed */ }
        }
        if (status === 409) {
            return { kind: "conflict", message: "Има конфликт с предишната заявка. Запазваме същия ключ. Свържи се с нас за проверка на поръчката." };
        }
        if (status === 401 || status === 403) {
            return { kind: "uncertain", message: "Не можем да потвърдим потребителската сесия. Влез отново в първоначалния акаунт и възстанови същата заявка." };
        }
        if (status === 429) {
            return { kind: "rateLimited", message: "Твърде много заявки. Изчакай и възстанови същата поръчка." };
        }
        if (status === 422) {
            return { kind: "uncertain", message: UNCERTAIN_ORDER_MESSAGE + " Сървърът отхвърли повторния опит. Свържи се с нас, преди да направиш нова поръчка." };
        }
        return { kind: "uncertain", message: UNCERTAIN_ORDER_MESSAGE };
    }

    const orderId = confirmedOrderId(response, current.ownerId);
    if (orderId === null) return { kind: "uncertain", message: UNCERTAIN_ORDER_MESSAGE };

    try {
        // Preserve the authorized guest status lookup before discarding the
        // recovery snapshot. If storage fails, keep the same attempt/key.
        if (current.ownerId === null && isRecord(response)) {
            saveGuestOrderReceipt(orderId, response.guest_token, storage);
        }
        // Only remove unmodified purchased lines. Preserve changes made
        // after starting checkout, including products added in another tab.
        deps.removePurchased(current.cart);
        if (!clearPendingOrder(current.payload.idempotency_key, storage)) {
            return { kind: "confirmed", orderId, cleanupPending: true };
        }
        return { kind: "confirmed", orderId, cleanupPending: false };
    } catch {
        // The API confirmed the order. Do not generate a new key even if
        // browser storage cleanup failed; replay remains safe.
        return { kind: "confirmed", orderId, cleanupPending: true };
    }
}
