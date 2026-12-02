// src/api/adminAnalytics.ts
import api from "./client";

/** Social breakdown row */
export type SocialBreakdownRow = {
  key: "linkedin" | "instagram" | "facebook" | "tiktok" | "twitter" | string;
  label: string;
  value: number;
};

export type AdminOverviewResponse = {
  ok: boolean;
  days: number;
  totals: {
    views: number;
    unique_sessions: number;
    click_call: number;
    click_save_contact: number;
    click_share: number;
    click_leave_contact: number;
    exchange_unlocked: number;
    jumplink_prompt_open: number;
    jumplink_continue: number;
    leads: number;

    // ✅ NEW
    social_clicks: number;
  };
  series: {
    views_by_day: Array<{ d: string; c: number }>;
  };

  // ✅ NEW: optional (ако го върнеш от backend)
  social?: {
    breakdown: SocialBreakdownRow[];
  };
};

export type AdminCardsResponse = {
  ok: boolean;
  days: number;
  sort?: string;
  dir?: "asc" | "desc";
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  cards: Array<{
    uid: string;
    label: string | null;
    status: string | null;
    last_scanned_at: string | null;
    owner: { email: string | null };
    stats: {
      views: number;
      calls: number;
      unique_sessions: number;
      leads: number;

      // ✅ NEW
      social_clicks: number;

      // ✅ NEW: optional breakdown per card (ако го върнеш)
      social_breakdown?: SocialBreakdownRow[];
    };
  }>;
};

export type AdminCardStatsResponse = {
  ok: boolean;
  days: number;
  card: {
    uid: string;
    label: string | null;
    status: string | null;
    last_scanned_at: string | null;
    owner?: { email?: string | null };
  };
  totals: {
    views: number;
    unique_sessions: number;
    click_call: number;
    click_save_contact: number;
    click_share: number;
    click_leave_contact: number;
    exchange_unlocked: number;
    jumplink_prompt_open: number;
    jumplink_continue: number;
    leads: number;
    social_clicks: number;
  };
  series: {
    views_by_day: Array<{ d: string; c: number }>;
  };

  social?: {
    breakdown: SocialBreakdownRow[];
  };
};

export async function fetchAdminAnalyticsOverview(
  days = 30
): Promise<AdminOverviewResponse> {
  const { data } = await api.get(`/admin/analytics/overview`, { params: { days } });
  return data;
}

export async function fetchAdminAnalyticsCards(params: {
  days: number;
  q?: string;
  page?: number;
  sort?:
    | "views"
    | "calls"
    | "social_clicks" 
    | "unique_sessions"
    | "leads"
    | "last_scanned_at"
    | "created_at"
    | "status";
  dir?: "asc" | "desc";
}): Promise<AdminCardsResponse> {
  const { data } = await api.get("/admin/analytics/cards", { params });
  return data;
}

export async function fetchAdminAnalyticsCardStats(
  uid: string,
  days = 30
): Promise<AdminCardStatsResponse> {
  const { data } = await api.get(`/admin/analytics/cards/${uid}/stats`, {
    params: { days },
  });
  return data;
}
