import api from "./client"; // <-- нагласи пътя спрямо проекта ти

export type CreateOrderItem = {
  product_variant_id: number;
  quantity: number;
  customization?: Record<string, unknown>;
};

export type CreateOrderPayload = {
  customer_name: string;
  customer_email: string;
  customer_phone: string; // ✅ задължително
  shipping_address?: string | null;
  currency?: string; // default EUR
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

export async function createOrder(payload: CreateOrderPayload): Promise<CreatedOrder> {
  const { data } = await api.post("/orders", payload);
  return data.order as CreatedOrder;
}

export async function getOrder(id: number, guestToken?: string | null) {
  const { data } = await api.get(`/orders/${id}`, {
    params: guestToken ? { guest_token: guestToken } : undefined,
    headers: guestToken ? { "X-Guest-Token": guestToken } : undefined,
  });
  return data.order;
}

export async function confirmOrderByEmail(token: string) {
  const { data } = await api.get(`/orders/confirm`, {
    params: { token },
  });
  return data as { message: string; order_id?: number };
}
