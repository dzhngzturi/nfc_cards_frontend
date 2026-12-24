import { isPositiveInteger, isRecord } from "./validation";
import { isValidMoneyCents } from "../../utils/money";

// Match Laravel OrderStatus::TRANSITIONS and the order payment states.
export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "completed", "cancelled"] as const;
export const PAYMENT_STATUSES = ["unpaid", "paid", "failed", "refunded"] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];
export type OrderPaymentStatus = typeof PAYMENT_STATUSES[number];

export type VerifiedOrder = {
  id: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  totalCents: number;
  emailConfirmed: boolean;
};

export function parseOrderId(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9][0-9]*(?![\s\S])/.test(value)) return null;
  const id = Number(value);
  return isPositiveInteger(id) ? id : null;
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return ORDER_STATUSES.some((status) => status === value);
}

export function isPaymentStatus(value: unknown): value is OrderPaymentStatus {
  return PAYMENT_STATUSES.some((status) => status === value);
}

export function isConfirmationToken(value: unknown): value is string {
  return typeof value === "string" && value.length === 48 && /^[A-Za-z0-9]{48}$/.test(value);
}

export function parseConfirmationLink(params: URLSearchParams): { orderId: number; token: string } | null {
  if (params.getAll("order_id").length !== 1 || params.getAll("token").length !== 1) return null;
  const orderId = parseOrderId(params.get("order_id"));
  const token = params.get("token");
  return orderId !== null && isConfirmationToken(token) ? { orderId, token } : null;
}

// Extract only the status fields needed by the public screen. Never retain
// customer contact details, items or credentials in its component state.
export function parseVerifiedOrder(value: unknown, expectedId: number): VerifiedOrder {
  if (!isPositiveInteger(expectedId) || !isRecord(value) || value.id !== expectedId ||
      !isOrderStatus(value.status) || !isPaymentStatus(value.payment_status) ||
      value.currency !== "EUR" || !isValidMoneyCents(value.total_cents) ||
      !(value.email_confirmed_at === null ||
        (typeof value.email_confirmed_at === "string" &&
          /^\d{4}-\d{2}-\d{2}T/.test(value.email_confirmed_at) &&
          Number.isFinite(Date.parse(value.email_confirmed_at))))) {
    throw new Error("Invalid order status response");
  }
  return {
    id: expectedId,
    status: value.status,
    paymentStatus: value.payment_status,
    totalCents: value.total_cents,
    emailConfirmed: value.email_confirmed_at !== null,
  };
}

export type StatusFailure = { message: string; retry: boolean };

export function orderLookupFailure(status?: number): StatusFailure {
  if (status === 401 || status === 403 || status === 404) {
    return { message: "Поръчката не е достъпна с тази сесия. Влез в акаунта, с който си я направил, или използвай първоначалния раздел на браузъра.", retry: false };
  }
  if (status === 429) return { message: "Твърде много заявки. Изчакай и опитай отново.", retry: true };
  return { message: "Не успяхме да проверим състоянието на поръчката. Това не означава, че тя не е записана.", retry: true };
}

export function confirmationFailure(status?: number): StatusFailure {
  if (status === 400 || status === 404 || status === 422) {
    return { message: "Линкът е невалиден или вече е използван. Възможно е имейлът вече да е потвърден. Провери състоянието на поръчката, ако имаш достъп.", retry: false };
  }
  if (status === 429) return { message: "Твърде много заявки. Изчакай и опитай отново.", retry: true };
  return { message: "Не получихме сигурен отговор за потвърждението на имейла. Провери състоянието на поръчката или опитай отново.", retry: true };
}

export const ORDER_LABELS: Record<OrderStatus, string> = {
  pending: "Приета",
  confirmed: "Потвърдена от екипа",
  processing: "В обработка",
  shipped: "Изпратена",
  completed: "Завършена",
  cancelled: "Отказана",
};

export const PAYMENT_LABELS: Record<OrderPaymentStatus, string> = {
  unpaid: "Неплатена",
  paid: "Платена",
  failed: "Неуспешно плащане",
  refunded: "Възстановено плащане",
};
