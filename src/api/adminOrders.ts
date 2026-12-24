import api from "./client";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export type AdminOrderItem = {
  id: number;
  order_id: number;
  product_id: number | null;
  product_variant_id: number | null;
  quantity: number;
  unit_price_cents: number;
  total_price_cents?: number;
  customization: string | Record<string, unknown> | null;
  [key: string]: unknown;
};

export type AdminOrder = {
  id: number;
  status: OrderStatus;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  customer_address?: string | null;
  total_cents: number;
  payment_status?: string | null;
  payment_provider?: string | null;
  email_confirmed_at: string | null;
  created_at: string;
  updated_at?: string;
  items_count?: number;
  items?: AdminOrderItem[];
  user?: Record<string, unknown> | null;
  [key: string]: unknown;
};

export type LaravelPage<T> = {
  current_page: number;
  data: T[];
  first_page_url?: string;
  from: number | null;
  last_page: number;
  last_page_url?: string;
  next_page_url?: string | null;
  path?: string;
  per_page: number;
  prev_page_url?: string | null;
  to: number | null;
  total: number;
};

export type AdminOrdersFilters = {
  status?: OrderStatus | "";
  q?: string;
  page?: number;
  per_page?: number;
};

export async function getAdminOrders(
  filters: AdminOrdersFilters = {},
  signal?: AbortSignal,
): Promise<LaravelPage<AdminOrder>> {
  const { data } = await api.get<{
    ok: boolean;
    orders: LaravelPage<AdminOrder>;
  }>("/admin/orders", {
    signal,
    params: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.q?.trim() ? { q: filters.q.trim() } : {}),
      ...(filters.page ? { page: filters.page } : {}),
      ...(filters.per_page ? { per_page: filters.per_page } : {}),
    },
  });

  return data.orders;
}

export async function getAdminOrder(id: number): Promise<AdminOrder> {
  const { data } = await api.get<{ ok: boolean; order: AdminOrder }>(
    `/admin/orders/${id}`,
  );
  return data.order;
}

export async function updateAdminOrderStatus(
  id: number,
  status: OrderStatus,
): Promise<AdminOrder> {
  const { data } = await api.patch<{ ok: boolean; order: AdminOrder }>(
    `/admin/orders/${id}/status`,
    { status },
  );
  return data.order;
}

export async function confirmAdminOrderManually(
  id: number,
): Promise<AdminOrder> {
  const { data } = await api.post<{ ok: boolean; order: AdminOrder }>(
    `/admin/orders/${id}/confirm-manually`,
  );
  return data.order;
}

export async function resendAdminOrderConfirmation(
  id: number,
): Promise<string> {
  const { data } = await api.post<{ ok: boolean; message: string }>(
    `/admin/orders/${id}/resend-confirmation`,
  );
  return data.message;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Нова",
  confirmed: "Потвърдена",
  processing: "Обработва се",
  shipped: "Изпратена",
  completed: "Завършена",
  cancelled: "Отказана",
};

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function getOrderStatusBlockReason(
  order: AdminOrder,
  next: OrderStatus,
): string | null {
  const allowed = ORDER_STATUS_TRANSITIONS[order.status] ?? [];

  if (!allowed.includes(next)) {
    return "Непозволена промяна на статуса.";
  }

  if (next === "confirmed" && !order.email_confirmed_at) {
    return "Клиентът първо трябва да потвърди имейла си.";
  }

  if (next === "completed" && order.payment_status !== "paid") {
    return "Неплатена поръчка не може да бъде завършена.";
  }

  if (next === "cancelled" && order.payment_status === "paid") {
    return "Платена поръчка не може да бъде отказана.";
  }
  if (
    next === "shipped" &&
    order.payment_provider === "bank_transfer" &&
    order.payment_status !== "paid"
  ) {
    return "Поръчката трябва да бъде платена преди изпращане.";
  }

  return null;
}

export function getOrderPaymentBlockReason(
  order: AdminOrder,
): string | null {
  if (order.payment_status === "paid") {
    return "Поръчката вече е отбелязана като платена.";
  }

  if (order.status === "cancelled") {
    return "Отказана поръчка не може да бъде отбелязана като платена.";
  }

  if (order.payment_status !== "unpaid") {
    return "Текущият статус не позволява потвърждение на плащането.";
  }

  if (
    order.payment_provider === "cash_on_delivery" &&
    order.status !== "shipped"
  ) {
    return "При наложен платеж поръчката първо трябва да бъде изпратена.";
  }

  return null;
}

export async function markAdminOrderAsPaid(id: number) {
  const { data } = await api.post(
    `/admin/orders/${id}/mark-paid`
  );

  return data;
}