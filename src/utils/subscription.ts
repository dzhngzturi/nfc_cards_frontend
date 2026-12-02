import type { SubscriptionStatus, SubscriptionPlan } from "../api/subscription";

export type DisplaySubscriptionStatus = SubscriptionStatus | "expiring_soon" | "not_started" | "inactive";

export const STATUS_META: Record<
  DisplaySubscriptionStatus,
  { label: string; className: string }
> = {
  expiring_soon: { label: "Изтича скоро", className: "bg-amber-50 text-amber-700" },
  not_started: { label: "Предстоящ", className: "bg-blue-50 text-blue-700" },
  inactive: { label: "Неактивен", className: "bg-zinc-100 text-zinc-600" },
  active: {
    label: "Активен",
    className: "bg-emerald-50 text-emerald-700",
  },
  expired: {
    label: "Изтекъл",
    className: "bg-red-50 text-red-700",
  },
  not_activated: {
    label: "Неактивиран",
    className: "bg-zinc-100 text-zinc-600",
  },
};

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  included_year: "Включена първа година",
  renewal_year: "Годишен абонамент",
  renewal_month: "Месечен абонамент",
};

