// src/api/publicInquiries.ts
import api from "./client";

export type PublicInquiryPayload = {
  full_name: string;
  email: string;
  phone: string;
  business_type?: string | null;
  message: string;

  source?: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  referrer?: string | null;
};

export type PublicInquiryResponse =
  | { ok: true; id: number }
  | { ok: false; message: string };

function getUtmParam(name: string): string | null {
  try {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
  } catch {
    return null;
  }
}

export async function sendPublicInquiry(payload: PublicInquiryPayload): Promise<PublicInquiryResponse> {
  const withTracking: PublicInquiryPayload = {
    source: payload.source ?? "website",
    utm_source: payload.utm_source ?? getUtmParam("utm_source"),
    utm_medium: payload.utm_medium ?? getUtmParam("utm_medium"),
    utm_campaign: payload.utm_campaign ?? getUtmParam("utm_campaign"),
    referrer: payload.referrer ?? (document.referrer || null),
    ...payload,
  };

  const { data } = await api.post("/public/inquiries", withTracking);
  return data;
}
