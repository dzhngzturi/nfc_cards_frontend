import api from "./client";
import type { MySubscription } from "./subscription";

type CardOwner = {
  id: number;
  name: string;
  email: string;
};

export type CardOwnerOption = {
  id: number;
  name: string;
  email?: string;
};

export async function getCardOwnerOptions(): Promise<CardOwnerOption[]> {
  const { data } = await api.get<CardOwnerOption[]>("/admin/cards/owner-options");
  return data;
}

type Subscription = {
  id: number;
  plan: string;
  status: string;
  starts_at: string;
  ends_at: string;
};

type CardProfile = {
  id: number;
  subscriptions?: Subscription[];
};

export type AdminCard = {
  id: number;
  uid: string;
  profile?: CardProfile | null;
  subscription_summary: MySubscription;
  label: string | null;
  status: "active" | "inactive" | string;
  last_scanned_at?: string | null;
  created_at?: string;
  user?: CardOwner | null;
};

type CardsPaginator = {
  data: AdminCard[];
  current_page: number;
  last_page: number;
  total: number;
};

export async function getAdminCards(page: number, search: string): Promise<CardsPaginator> {
  const { data } = await api.get<CardsPaginator>("/admin/cards", { params: { page, search: search || undefined } });
  return data;
}

export async function createAdminCard(payload: { uid: string; label: string | null; status: "active" | "inactive"; user_id: number }) {
  await api.post("/admin/cards", payload);
}

export async function updateAdminCard(id: number, payload: { label?: string | null; status?: "active" | "inactive" }) {
  await api.put(`/admin/cards/${id}`, payload);
}

export async function activateAdminCardSubscription(id: number) {
  await api.post(`/admin/cards/${id}/activate-subscription`);
}
