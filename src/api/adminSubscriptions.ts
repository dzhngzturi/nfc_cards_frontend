import api from "./client";
import type { MySubscription } from "./subscription";
import type { DisplaySubscriptionStatus } from "../utils/subscription";

export type AdminSubscriptionFilter =
  | "all"
  | "active"
  | "expired"
  | "not_activated"
  | "inactive"
  | "not_started";
export type AdminSubscriptionStatistics = Record<Exclude<AdminSubscriptionFilter, "all"> | "total", number>;

type Subscription = {
  id: number;

  plan: string;

  status: string;
  display_status?: DisplaySubscriptionStatus;

  starts_at: string;

  ends_at: string;

  payment?: {
    payment_method: "cash" | "bank_transfer";
    confirmed_at: string;
    confirmed_by?: {
      id: number;
      name: string;
    } | null;
  } | null;
};

export type AdminSubscriptionProfile = {
  id: number;

  full_name: string | null;

  company: string | null;

  user?: {
    id: number;

    name: string;

    email: string;
  } | null;

  subscriptions: Subscription[];

  subscription_status: DisplaySubscriptionStatus;
  subscription_summary: MySubscription;
  can_activate_included_year: boolean;
  activation_card_id: number | null;

  days_remaining: number;
};

type PaginatedResponse = {
  data: AdminSubscriptionProfile[];

  current_page: number;

  last_page: number;

  total: number;
  statistics: AdminSubscriptionStatistics;
};

type RenewalResponse = {
  ok: boolean;

  message?: string;

  subscription?: Subscription;
};

export type RenewalPreview = { starts_at: string; ends_at: string };
export type RenewalMonths = 1 | 12;
export type RenewalPaymentMethod = "cash" | "bank_transfer";
export type RenewalPayload = {
  months: RenewalMonths;
  idempotency_key: string;
  payment_method: RenewalPaymentMethod;
  payment_confirmed: true;
};

export async function getAdminSubscriptions(page: number, filter: AdminSubscriptionFilter, search: string, signal?: AbortSignal): Promise<PaginatedResponse> {
  const params = new URLSearchParams({ page: String(page) });
  if (filter !== "all") params.set("status", filter);
  if (search) params.set("search", search);
  const { data } = await api.get<PaginatedResponse>("/admin/subscriptions", { params, signal });
  return data;
}

export async function getRenewalPreview(profileId: number, months: RenewalMonths, signal?: AbortSignal): Promise<RenewalPreview> {
  const { data } = await api.get<RenewalPreview>(`/admin/subscriptions/${profileId}/renew-preview`, { params: { months }, signal });
  return data;
}

export async function renewAdminSubscription(profileId: number, payload: RenewalPayload): Promise<RenewalResponse> {
  const { data } = await api.post<RenewalResponse>(`/admin/subscriptions/${profileId}/renew`, payload);
  return data;
}
