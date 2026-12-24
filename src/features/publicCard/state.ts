import { dialNumber, emailAddress, safeWebUrl } from "./links";

export type Mode = "standard" | "exchange" | "connect" | "jumplink";
export type PublicProfile = {
  full_name: string;
  job_title: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bio: string | null;
  social_links: Record<string, string>;
  mode: Mode;
  jumplink_url: string | null;
  avatar_url: string | null;
  cover_image_url: string | null;
  avatar_position: number;
  cover_position: number;
};
export type PublicCardResponse = {
  card: { uid: string; label: string | null };
  profile: PublicProfile;
};

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const optionalText = (value: unknown): string | null => typeof value === "string" && value.trim() ? value : null;
const position = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;

export function isPublicCardUid(uid: unknown): uid is string {
  return typeof uid === "string" && uid.length > 0 && uid.length <= 190 &&
    uid.trim() === uid && uid !== "." && uid !== ".." &&
    !/[/\\?#%]/.test(uid) && !Array.from(uid).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);
}
export function publicCardPath(uid: string): string {
  if (!isPublicCardUid(uid)) throw new Error("Невалиден идентификатор на визитката.");
  return `/public/cards/${encodeURIComponent(uid)}`;
}
export function normalizeMode(value: unknown): Mode {
  if (value === "direct") return "exchange";
  if (value == null || value === "standard") return "standard";
  if (value === "exchange" || value === "connect" || value === "jumplink") return value;
  throw new Error("Невалиден режим на визитката.");
}
export function parsePublicCard(raw: unknown, requestedUid: string): PublicCardResponse {
  if (!isPublicCardUid(requestedUid) || !record(raw) || !record(raw.card) ||
      raw.card.uid !== requestedUid || !record(raw.profile) || typeof raw.profile.full_name !== "string") {
    throw new Error("Невалиден отговор за визитката.");
  }
  const p = raw.profile;
  const social_links = record(p.social_links)
    ? Object.fromEntries(Object.entries(p.social_links).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
    : {};
  return {
    card: { uid: requestedUid, label: optionalText(raw.card.label) },
    profile: {
      full_name: p.full_name as string,
      job_title: optionalText(p.job_title), company: optionalText(p.company),
      phone: optionalText(p.phone), email: optionalText(p.email), website: optionalText(p.website),
      bio: optionalText(p.bio), social_links,
      mode: normalizeMode(p.mode), jumplink_url: safeWebUrl(p.jumplink_url),
      avatar_url: optionalText(p.avatar_url), cover_image_url: optionalText(p.cover_image_url),
      avatar_position: position(p.avatar_position), cover_position: position(p.cover_position),
    },
  };
}

export function cardVisibility(mode: Mode, exchangeUnlocked: boolean) {
  const exchangeLocked = mode === "exchange" && !exchangeUnlocked;
  return {
    exchangeLocked,
    contacts: mode === "standard" || (mode === "exchange" && !exchangeLocked),
    social: mode !== "jumplink" && !exchangeLocked,
    qr: mode === "connect",
    jumplink: mode === "jumplink",
  };
}

export type PublicLead = { name: string; phone: string; email: string; message: string; consent: boolean };
export const LEAD_LIMITS = { name: 255, phone: 50, email: 255, message: 1000 } as const;

export function buildLeadPayload(lead: PublicLead) {
  const name = lead.name.trim(), phone = lead.phone.trim(), email = lead.email.trim(), message = lead.message.trim();
  if (!name) throw new Error("Моля, въведете вашето име.");
  if (!dialNumber(phone)) throw new Error("Моля, въведете валиден телефонен номер.");
  if (email && !emailAddress(email)) throw new Error("Моля, въведете валиден имейл адрес.");
  for (const [field, value] of Object.entries({ name, phone, email, message })) {
    if (Array.from(value).length > LEAD_LIMITS[field as keyof typeof LEAD_LIMITS]) throw new Error("Въведените данни са твърде дълги.");
  }
  if (lead.consent !== true) throw new Error("Необходимо е съгласие за обработка на личните данни.");
  return { name, phone, email: email || null, message: message || null };
}
