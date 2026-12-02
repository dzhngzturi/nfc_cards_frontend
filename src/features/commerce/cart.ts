import type { OrderDraft, OrderItemPayload, ProductCustomization } from "./types";

const CART_STORAGE_KEY = "turitech_cart_v1";
const MAX_CART_LINES = 100;
const MAX_QUANTITY = 100;

export type CartItem = OrderDraft & {
  cart_item_id: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isCustomization(value: unknown): value is ProductCustomization {
  if (!isRecord(value)) return false;
  if (value.type === "none") return value.data === null;
  if (!isRecord(value.data)) return false;
  if (value.type === "nfc_card") {
    const d = value.data;
    return (
      typeof d.full_name === "string" &&
      typeof d.company === "string" &&
      typeof d.font_size_name === "number" && Number.isFinite(d.font_size_name) &&
      typeof d.font_size_company === "number" && Number.isFinite(d.font_size_company) &&
      (d.font_color === "white" || d.font_color === "black") &&
      (d.back_logo_url === undefined || typeof d.back_logo_url === "string") &&
      (d.back_logo_path === undefined || typeof d.back_logo_path === "string")
    );
  }
  if (value.type === "review") {
    const d = value.data;
    return (
      typeof d.business_name === "string" &&
      typeof d.destination_url === "string" &&
      (d.logo_url === undefined || typeof d.logo_url === "string") &&
      (d.logo_path === undefined || typeof d.logo_path === "string")
    );
  }
  return false;
}

function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.cart_item_id === "string" &&
    value.cart_item_id.length > 0 &&
    isPositiveInteger(value.product_id) &&
    typeof value.product_slug === "string" &&
    value.product_slug.trim().length > 0 &&
    (value.product_variant_id === null || isPositiveInteger(value.product_variant_id)) &&
    isPositiveInteger(value.quantity) && value.quantity <= MAX_QUANTITY &&
    isCustomization(value.customization)
  );
}

function isOrderDraft(value: OrderDraft): boolean {
  return isCartItem({ ...value, cart_item_id: "validation" });
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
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
    return parsed.filter((item): item is CartItem => {
      if (!isCartItem(item) || seen.has(item.cart_item_id)) return false;
      seen.add(item.cart_item_id);
      return true;
    }).slice(0, MAX_CART_LINES);
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]): void {
  const target = storage();
  if (!target) throw new Error("Количката не може да се запази в този браузър.");
  try {
    target.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("turitech:cart-changed"));
  } catch {
    throw new Error("Количката не може да се запази. Провери свободното място в браузъра.");
  }
}

function newItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getCart(): CartItem[] {
  return readCart();
}

export function addToCart(draft: OrderDraft): CartItem {
  if (!isOrderDraft(draft)) throw new Error("Невалидни данни за продукт или персонализация.");
  const items = readCart();
  if (items.length >= MAX_CART_LINES) throw new Error("Количката е пълна.");
  const item: CartItem = { ...draft, cart_item_id: newItemId() };
  writeCart([...items, item]);
  return item;
}

export function updateCartQuantity(cartItemId: string, quantity: number): void {
  if (!isPositiveInteger(quantity) || quantity > MAX_QUANTITY) {
    throw new Error("Количеството трябва да бъде между 1 и 100.");
  }
  const items = readCart();
  if (!items.some((item) => item.cart_item_id === cartItemId)) return;
  writeCart(items.map((item) => item.cart_item_id === cartItemId ? { ...item, quantity } : item));
}

export function updateCartCustomization(cartItemId: string, customization: ProductCustomization): void {
  if (!isCustomization(customization)) throw new Error("Невалидна персонализация.");
  const items = readCart();
  if (!items.some((item) => item.cart_item_id === cartItemId)) return;
  writeCart(items.map((item) => item.cart_item_id === cartItemId ? { ...item, customization } : item));
}

export function removeFromCart(cartItemId: string): void {
  const items = readCart();
  if (!items.some((item) => item.cart_item_id === cartItemId)) return;
  writeCart(items.filter((item) => item.cart_item_id !== cartItemId));
}

export function clearCart(): void {
  writeCart([]);
}

export function getCartCount(): number {
  return readCart().reduce((sum, item) => sum + item.quantity, 0);
}

export function toOrderItemsPayload(items: CartItem[]): OrderItemPayload[] {
  return items.map((item) => ({
    product_id: item.product_id,
    ...(item.product_variant_id !== null ? { product_variant_id: item.product_variant_id } : {}),
    quantity: item.quantity,
    customization: item.customization.type === "none" ? null : JSON.stringify(item.customization),
  }));
}
