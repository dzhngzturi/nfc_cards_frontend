
import type {
  OrderDraft,
  ProductCustomization,
} from "./types";

import {
  isRecord,
  isOrderDraft,
  isCustomization,
  isValidQuantity,
  MAX_QUANTITY,
} from "./validation";

const CART_STORAGE_KEY = "turitech_cart_v1";
const MAX_CART_LINES = 100;

export type CartItem = OrderDraft & {
  cart_item_id: string;
};

function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;

  return (
    typeof value.cart_item_id === "string" &&
    value.cart_item_id.length > 0 &&
    isOrderDraft(value)
  );
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined"
      ? null
      : window.localStorage;
  } catch {
    return null;
  }
}

function readCart(): CartItem[] {
  try {
    const raw = storage()?.getItem(CART_STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();

    return parsed
      .filter((item): item is CartItem => {
        if (
          !isCartItem(item) ||
          seen.has(item.cart_item_id)
        ) {
          return false;
        }

        seen.add(item.cart_item_id);

        return true;
      })
      .slice(0, MAX_CART_LINES);
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]): void {
  const target = storage();

  if (!target) {
    throw new Error(
      "Количката не може да се запази в този браузър.",
    );
  }

  try {
    target.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(items),
    );

    window.dispatchEvent(
      new Event("turitech:cart-changed"),
    );
  } catch {
    throw new Error(
      "Количката не може да се запази. Провери свободното място в браузъра.",
    );
  }
}

function newItemId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

export function getCart(): CartItem[] {
  return readCart();
}

export function addToCart(draft: OrderDraft): CartItem {
  if (!isOrderDraft(draft)) {
    throw new Error(
      "Невалидни данни за продукт или персонализация.",
    );
  }

  const items = readCart();

  if (items.length >= MAX_CART_LINES) {
    throw new Error("Количката е пълна.");
  }

  const item: CartItem = {
    ...draft,
    cart_item_id: newItemId(),
  };

  writeCart([...items, item]);

  return item;
}

export function updateCartQuantity(
  cartItemId: string,
  quantity: number,
): void {
  if (!isValidQuantity(quantity)) {
    throw new Error(
      `Количеството трябва да бъде между 1 и ${MAX_QUANTITY}.`,
    );
  }

  const items = readCart();

  if (
    !items.some(
      (item) => item.cart_item_id === cartItemId,
    )
  ) {
    return;
  }

  writeCart(
    items.map((item) =>
      item.cart_item_id === cartItemId
        ? { ...item, quantity }
        : item,
    ),
  );
}

export function updateCartCustomization(
  cartItemId: string,
  customization: ProductCustomization,
): void {
  if (!isCustomization(customization)) {
    throw new Error("Невалидна персонализация.");
  }

  const items = readCart();

  if (
    !items.some(
      (item) => item.cart_item_id === cartItemId,
    )
  ) {
    return;
  }

  writeCart(
    items.map((item) =>
      item.cart_item_id === cartItemId
        ? { ...item, customization }
        : item,
    ),
  );
}

export function removeFromCart(
  cartItemId: string,
): void {
  const items = readCart();

  if (
    !items.some(
      (item) => item.cart_item_id === cartItemId,
    )
  ) {
    return;
  }

  writeCart(
    items.filter(
      (item) => item.cart_item_id !== cartItemId,
    ),
  );
}

export function clearCart(): void {
  writeCart([]);
}

export function getCartCount(): number {
  return readCart().reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
}