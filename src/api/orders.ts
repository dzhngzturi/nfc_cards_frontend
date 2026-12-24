import api, { authSession } from "./client";
import { isPositiveInteger } from "../features/commerce/validation";
import { isConfirmationToken, parseVerifiedOrder, type VerifiedOrder } from "../features/commerce/orderStatus";
import { isGuestOrderToken } from "../features/commerce/orderReceipt";

import type { PaymentMethod } from "./payments";
export { getPaymentMethods, type PaymentMethod, type PaymentMethods } from "./payments";

export type CreateOrderItem = {
  product_id?: number;
  product_variant_id?: number;
  quantity: number;
  customization?: Record<string, unknown> | string | null;
};

export type CreateOrderPayload = {
  idempotency_key: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address?: string | null;
  currency?: string;
  payment_method?: PaymentMethod;
  items: CreateOrderItem[];
};

export type CreatedOrder = {
  id: number;
  guest_token: string | null;
  status: string;
  payment_status: string;
  total_cents: number;
  currency: string;
};

export async function createOrder(
  payload: CreateOrderPayload,
  ownerId: number | null,
): Promise<CreatedOrder> {
  const session = authSession.getSnapshot();
  const token = authSession.getToken();
  if (session.status === "checking" || session.status === "unavailable" ||
      session.user?.id !== (ownerId ?? undefined) ||
      (ownerId === null ? token !== null : !token)) {
    throw new Error("Потребителската сесия е променена. Възстанови първоначалната сесия.");
  }
  const { idempotency_key, ...body } = payload;

  const { data } = await api.post("/orders", body, {
    timeout: 30_000,
    headers: {
      "Idempotency-Key": idempotency_key,
      // Pin the verified session at dispatch, including explicit guest mode.
      Authorization: token ? `Bearer ${token}` : false,
    },
  });

  return data?.order as CreatedOrder;
}

export type OrderAccess =
  | { ownerId: number; guestToken?: never }
  | { ownerId: null; guestToken: string };

export async function getOrder(
  id: number,
  access: OrderAccess,
  signal?: AbortSignal,
): Promise<VerifiedOrder> {
  const session = authSession.getSnapshot();
  const token = authSession.getToken();
  if (!isPositiveInteger(id) ||
      session.status === "checking" || session.status === "unavailable" ||
      session.user?.id !== (access.ownerId ?? undefined) ||
      (access.ownerId === null
        ? token !== null || !isGuestOrderToken(access.guestToken)
        : !isPositiveInteger(access.ownerId) || !token || access.guestToken !== undefined)) {
    throw new Error("Invalid order access");
  }

  const { data } = await api.get(`/orders/${id}`, {
    timeout: 15_000,
    signal,
    headers: access.ownerId === null
      ? { Authorization: false, "X-Guest-Token": access.guestToken }
      : { Authorization: `Bearer ${token}` },
  });

  // Discard a response if login/logout occurred while the request was in flight.
  const current = authSession.getSnapshot();
  if (authSession.getToken() !== token ||
      current.status !== session.status ||
      current.user?.id !== session.user?.id) {
    throw new Error("Order session changed");
  }
  return parseVerifiedOrder(data?.order, id);
}

export async function confirmOrderByEmail(
  orderId: number,
  token: string,
): Promise<{ ok: true }> {
  if (!isPositiveInteger(orderId) || !isConfirmationToken(token)) {
    throw new Error("Invalid order confirmation link");
  }
  const { data } = await api.get("/orders/confirm", {
    timeout: 15_000,
    headers: { Authorization: false },
    params: { order_id: orderId, token },
  });
  if (data?.ok !== true) throw new Error("Invalid order confirmation response");
  return { ok: true };
}
