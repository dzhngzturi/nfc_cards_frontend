
import type {
  OrderDraft,
  ProductCustomization,
} from "./types";

import {
  isCartItem,
  MAX_CART_LINES,
  CART_LIMIT_ERROR,
  isOrderDraft,
  isCustomization,
  isValidQuantity,
  MAX_QUANTITY,
} from "./validation";

import { generateUUID } from "../../utils/uuid";

const CART_STORAGE_KEY = "turitech_cart_v1";

export type CartItem = OrderDraft & {
  cart_item_id: string;
};

function storage(): Storage | null {
  try {
    return typeof window === "undefined"
      ? null
      : window.localStorage;
  } catch {
    return null;
  }
}

function readCart(strict = false): CartItem[] {
  try {
    const target = storage();
    if (strict && !target) throw new Error("Количката не е достъпна.");
    const raw = target?.getItem(CART_STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      if (strict) throw new Error("Невалидни данни в количката.");
      return [];
    }

    const seen = new Set<string>();

    return parsed
      .filter((item): item is CartItem => {
        if (
          !isCartItem(item) ||
          seen.has(item.cart_item_id)
        ) {
          if (strict) throw new Error("Невалидни данни в количката.");
          return false;
        }

        seen.add(item.cart_item_id);

        return true;
      });
  } catch (error) {
    if (strict) throw error;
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
    throw new Error(CART_LIMIT_ERROR);
  }

  const item: CartItem = {
    ...draft,
    cart_item_id: generateUUID(),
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

export function removePurchasedCartItems(purchased: CartItem[]): void {
  const keys = new Map(purchased.map((item) => [item.cart_item_id, JSON.stringify(item)]));
  const items = readCart(true);
  const remaining = items.filter((item) =>
    keys.get(item.cart_item_id) !== JSON.stringify(item),
  );
  if (remaining.length !== items.length) writeCart(remaining);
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