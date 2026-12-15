import { generateUUID } from "../../utils/uuid";

const STORAGE_KEY = "turitech:order-idempotency:v1";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getPendingOrderKey(): string | null {
    const key = sessionStorage.getItem(STORAGE_KEY);

    if (key === null) {
        return null;
    }

    if (!UUID_PATTERN.test(key)) {
        throw new Error(
            "Не можем да възстановим предишната заявка за поръчка.",
        );
    }

    return key;
}

export function getOrCreateOrderKey(): string {
    const existing = getPendingOrderKey();

    if (existing !== null) {
        return existing;
    }

    const key = generateUUID();

    sessionStorage.setItem(STORAGE_KEY, key);

    return key;
}

export function clearPendingOrderKey(key: string): void {
    if (getPendingOrderKey() === key) {
        sessionStorage.removeItem(STORAGE_KEY);
    }
}