import type { CreateOrderPayload, PaymentMethod } from "../../api/orders";
import { generateUUID } from "../../utils/uuid";
import type { CartItem } from "./cart";
import { getCartItemsError, isPositiveInteger, isRecord } from "./validation";
import { toOrderItemsPayload } from "./orderPayload";
import { isPaymentMethod, validateCheckoutContact, type CheckoutContact } from "./checkoutValidation";

export const PENDING_ORDER_STORAGE_KEY = "turitech:order-idempotency:v2";
export const LEGACY_ORDER_STORAGE_KEY = "turitech:order-idempotency:v1";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RECOVERY_ERROR = "Не можем безопасно да възстановим предишната заявка. Не прави нова поръчка, преди да се свържеш с нас.";
type OrderStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Persist the exact body and original lines, not merely a reusable UUID.
// Only the current tab's sessionStorage is used; credentials are never saved.
export type PendingOrder = {
    kind: "pending";
    ownerId: number | null;
    payload: CreateOrderPayload;
    cart: CartItem[];
};
export type PendingOrderState = PendingOrder | { kind: "legacy"; key: string } | null;

function isKey(value: unknown): value is string {
    return typeof value === "string" && UUID_PATTERN.test(value);
}

function isOwner(value: unknown): value is number | null {
    return value === null || isPositiveInteger(value);
}

function isPendingOrder(value: unknown): value is PendingOrder {
    if (!isRecord(value) || value.kind !== "pending" || !isOwner(value.ownerId) ||
        !Array.isArray(value.cart) || getCartItemsError(value.cart) ||
        !isRecord(value.payload)) return false;
    const body = value.payload;
    if (!isKey(body.idempotency_key) || body.currency !== "EUR" ||
        !isPaymentMethod(body.payment_method) ||
        typeof body.customer_name !== "string" || typeof body.customer_email !== "string" ||
        typeof body.customer_phone !== "string" || typeof body.shipping_address !== "string" ||
        !Array.isArray(body.items)) return false;

    const { valid } = validateCheckoutContact({
        name: body.customer_name,
        email: body.customer_email,
        phone: body.customer_phone,
        address: body.shipping_address,
    });
    if (!valid) return false;

    try {
        return JSON.stringify(toOrderItemsPayload(value.cart as CartItem[])) === JSON.stringify(body.items);
    } catch {
        return false;
    }
}

export function readPendingOrder(storage: OrderStorage = sessionStorage): PendingOrderState {
    const raw = storage.getItem(PENDING_ORDER_STORAGE_KEY);
    const legacy = storage.getItem(LEGACY_ORDER_STORAGE_KEY);
    if (legacy !== null && !isKey(legacy)) throw new Error(RECOVERY_ERROR);
    if (raw === null) return legacy === null ? null : { kind: "legacy", key: legacy };

    try {
        const value: unknown = JSON.parse(raw);
        if (!isPendingOrder(value) || (legacy !== null && legacy !== value.payload.idempotency_key)) {
            throw new Error(RECOVERY_ERROR);
        }
        return value;
    } catch {
        throw new Error(RECOVERY_ERROR);
    }
}

export function createPendingOrder(
    contactInput: CheckoutContact,
    payment: PaymentMethod,
    originalCart: CartItem[],
    ownerId: number | null,
    storage: OrderStorage = sessionStorage,
): { attempt: PendingOrder; fresh: boolean } {
    const existing = readPendingOrder(storage);
    if (existing?.kind === "pending") throw new Error("Първо възстанови предишната заявка.");
    const { contact, valid } = validateCheckoutContact(contactInput);
    if (!valid || !isPaymentMethod(payment) || !isOwner(ownerId)) {
        throw new Error("Провери данните за поръчката.");
    }
    // Serialize the snapshot before making any network request.
    const cart = JSON.parse(JSON.stringify(originalCart)) as CartItem[];
    const items = toOrderItemsPayload(cart);
    const attempt: PendingOrder = {
        kind: "pending",
        ownerId,
        payload: {
            idempotency_key: existing?.key ?? generateUUID(),
            currency: "EUR",
            payment_method: payment,
            customer_name: contact.name,
            customer_email: contact.email,
            customer_phone: contact.phone,
            shipping_address: contact.address,
            items,
        },
        cart,
    };
    storage.setItem(PENDING_ORDER_STORAGE_KEY, JSON.stringify(attempt));
    // Keep an old key until the migrated request is definitively resolved.
    const stored = readPendingOrder(storage);
    if (stored?.kind !== "pending" || JSON.stringify(stored) !== JSON.stringify(attempt)) {
        throw new Error(RECOVERY_ERROR);
    }
    return { attempt, fresh: existing === null };
}

export function clearPendingOrder(key: string, storage: OrderStorage = sessionStorage): boolean {
    const current = readPendingOrder(storage);
    if (current?.kind !== "pending" || current.payload.idempotency_key !== key) return false;
    // Remove legacy key first; if that fails the full snapshot must remain.
    if (storage.getItem(LEGACY_ORDER_STORAGE_KEY) === key) storage.removeItem(LEGACY_ORDER_STORAGE_KEY);
    storage.removeItem(PENDING_ORDER_STORAGE_KEY);
    return true;
}
