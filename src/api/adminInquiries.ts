// src/api/adminInquiries.ts
import api from "./client";
import { parseAdminInquiryPage } from "../features/collections/adminRows";

export type InquiryStatus = "new" | "contacted" | "closed";

export type AdminInquiry = {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  business_type: string | null;
  message: string;

  source: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;

  ip?: string | null;
  user_agent?: string | null;

  status: InquiryStatus;
  created_at: string;
  updated_at?: string | null;
};

export type AdminInquiriesResponse = {
  ok: boolean;
  filters: {
    days: number;
    status: string;
    q: string | null;
    sort: string;
    dir: "asc" | "desc";
  };
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  inquiries: AdminInquiry[];
};

export type InquiryPage = {
  current_page: number;
  last_page: number;
  total: number;
  data: AdminInquiry[];
};

export type AdminInquiryResponse = {
  ok: boolean;
  inquiry: AdminInquiry;
};

export async function fetchAdminInquiries(params: {
  days: number; // 1 = Today
  status?: "all" | InquiryStatus;
  q?: string;
  page?: number;
  sort?: "created_at" | "status" | "full_name" | "email";
  dir?: "asc" | "desc";
}, signal?: AbortSignal): Promise<AdminInquiriesResponse> {
  const { data } = await api.get("/admin/inquiries", { params, signal });
  return data;
}

export async function getAdminInquiryPage(
  params: Parameters<typeof fetchAdminInquiries>[0], signal?: AbortSignal,
): Promise<InquiryPage> {
  return parseAdminInquiryPage(await fetchAdminInquiries(params, signal));
}

export async function fetchAdminInquiry(id: number): Promise<AdminInquiryResponse> {
  const { data } = await api.get(`/admin/inquiries/${id}`);
  return data;
}

export async function updateAdminInquiryStatus(id: number, status: InquiryStatus): Promise<AdminInquiryResponse> {
  const { data } = await api.patch(`/admin/inquiries/${id}`, { status });
  return data;
}

export async function deleteAdminInquiry(id: number): Promise<{ ok: boolean }> {
  const { data } = await api.delete(`/admin/inquiries/${id}`);
  return data;
}
