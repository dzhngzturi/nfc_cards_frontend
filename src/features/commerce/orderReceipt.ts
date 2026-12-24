import { isPositiveInteger } from "./validation";

type ReceiptStorage = Pick<Storage, "getItem" | "setItem">;

export const ORDER_RECEIPT_PREFIX = "turitech:order-receipt:v1:";

export function isGuestOrderToken(value: unknown): value is string {
  return typeof value === "string" && value.length === 36 &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function receiptKey(id: number): string {
  if (!isPositiveInteger(id)) throw new Error("Invalid order id");
  return ORDER_RECEIPT_PREFIX + id;
}

// Guest access stays in this tab, never in URLs or localStorage. Store
// no customer details and no bearer token. Do not silently overwrite
// another valid receipt for the same order with a different token.
export function readGuestOrderReceipt(id: number, storage: ReceiptStorage = sessionStorage): string | null {
  const token = storage.getItem(receiptKey(id));
  return isGuestOrderToken(token) ? token : null;
}

export function saveGuestOrderReceipt(id: number, token: unknown, storage: ReceiptStorage = sessionStorage): void {
  if (!isGuestOrderToken(token)) throw new Error("Invalid guest order token");
  const existing = readGuestOrderReceipt(id, storage);
  if (existing !== null && existing !== token) throw new Error("Guest order receipt mismatch");
  storage.setItem(receiptKey(id), token);
  if (readGuestOrderReceipt(id, storage) !== token) throw new Error("Guest order receipt was not saved");
}
