// src/api/dashboard.ts
import api from "./client";

export type DashboardStats = {
  views: number;
  calls: number;
  unique_sessions: number;
  saves: number;
  shares: number;
  leads: number;
  social_clicks: number;
};

export type DashboardOverviewCard = {
  uid: string;
  label?: string | null;
  status?: string | null;
  last_scanned_at?: string | null;
  stats: DashboardStats;
};

export type DashboardOverviewResponse = {
  ok: boolean;
  days: number;
  cards: DashboardOverviewCard[];
};

export async function fetchDashboardOverview(days = 30): Promise<DashboardOverviewResponse> {
  const res = await api.get(`/dashboard/overview`, { params: { days } });
  return res.data;
}
