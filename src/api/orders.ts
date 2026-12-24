import api, { authSession } from "./client";

export type PaymentMethod =
  | "cash_on_delivery"
  | "bank_transfer";

export type PaymentMethods = Record<PaymentMethod, boolean>;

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

export async function getPaymentMethods(): Promise<PaymentMethods> {
  const { data } = await api.get("/public/payment-methods");

  const methods = data?.payment_methods;

  if (
    typeof methods?.cash_on_delivery !== "boolean" ||
    typeof methods?.bank_transfer !== "boolean"
  ) {
    throw new Error("Invalid payment settings response");
  }

  return {
    cash_on_delivery: methods.cash_on_delivery,
    bank_transfer: methods.bank_transfer,
  };
}

export async function getOrder(
  id: number,
  guestToken?: string | null,
) {
  const { data } = await api.get(`/orders/${id}`, {
    params: guestToken
      ? { guest_token: guestToken }
      : undefined,
    headers: guestToken
      ? { "X-Guest-Token": guestToken }
      : undefined,
  });

  return data.order;
}

export async function confirmOrderByEmail(
  orderId: number,
  token: string,
): Promise<{ ok: true }> {
  const { data } = await api.get("/orders/confirm", {
    params: {
      order_id: orderId,
      token,
    },
  });

  if (data?.ok !== true) {
    throw new Error("Invalid order confirmation response");
  }

  return { ok: true };
}