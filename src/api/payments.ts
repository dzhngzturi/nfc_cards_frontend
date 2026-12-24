import api from "./client";

export type PaymentMethod = "cash_on_delivery" | "bank_transfer";
export type PaymentMethods = Record<PaymentMethod, boolean>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parsePaymentMethods(value: unknown): PaymentMethods {
  if (!isRecord(value) || !isRecord(value.payment_methods) ||
      typeof value.payment_methods.cash_on_delivery !== "boolean" ||
      typeof value.payment_methods.bank_transfer !== "boolean") {
    throw new Error("Невалиден отговор за начините на плащане.");
  }
  return {
    cash_on_delivery: value.payment_methods.cash_on_delivery,
    bank_transfer: value.payment_methods.bank_transfer,
  };
}

export async function getPaymentMethods(): Promise<PaymentMethods> {
  const { data } = await api.get<unknown>("/public/payment-methods");
  return parsePaymentMethods(data);
}

export async function getAdminPaymentMethods(signal?: AbortSignal): Promise<PaymentMethods> {
  const { data } = await api.get<unknown>("/admin/payment-settings", { signal });
  return parsePaymentMethods(data);
}

export async function saveAdminPaymentMethods(methods: PaymentMethods): Promise<PaymentMethods> {
  if (typeof methods.cash_on_delivery !== "boolean" || typeof methods.bank_transfer !== "boolean" ||
      (!methods.cash_on_delivery && !methods.bank_transfer)) {
    throw new Error("Трябва да има поне един активен начин на плащане.");
  }
  const { data } = await api.put<unknown>("/admin/payment-settings", {
    cash_on_delivery: methods.cash_on_delivery, bank_transfer: methods.bank_transfer,
  });
  if (!isRecord(data) || data.ok !== true) throw new Error("Няма потвърждение за записаните настройки.");
  return parsePaymentMethods(data);
}
