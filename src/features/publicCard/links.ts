export const SOCIAL_PLATFORMS = [
  "linkedin", "instagram", "facebook", "tiktok", "twitter", "whatsapp",
  "viber", "telegram", "snapchat", "revolut",
] as const;
export type SocialPlatform = typeof SOCIAL_PLATFORMS[number];

const prefixes = {
  telegram: "https://t.me/",
  snapchat: "https://www.snapchat.com/add/",
  revolut: "https://revolut.me/",
} as const;

// Allow explicit web addresses and unambiguous legacy bare domains, never
// arbitrary schemes, credentials, whitespace or browser URL repair.
export function safeWebUrl(raw: unknown, allowBare = true): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || /[\s\\]/u.test(value) || Array.from(value).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return null;
  const explicit = /^https?:\/\/[^/]/i.test(value);
  if (!explicit && (!allowBare || !/^[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:[:/?#]|$)/u.test(value))) return null;
  const href = explicit ? value : `https://${value}`;
  try {
    const url = new URL(href);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return href;
  } catch {
    return null;
  }
}

// Do not infer a country for ordinary calls. Bulgarian local numbers are
// expanded only for messaging platforms that require international numbers.
export function dialNumber(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!/^\+?[0-9(). -]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 17) return null;
  const international = value.startsWith("+") || digits.startsWith("00");
  const number = value.startsWith("+") ? digits : digits.startsWith("00") ? digits.slice(2) : digits;
  if (number.length < 7 || number.length > 15 || (international && number.startsWith("0"))) return null;
  return international ? `+${number}` : number;
}

export function internationalNumber(raw: unknown): string | null {
  const number = dialNumber(raw);
  if (!number) return null;
  const digits = number.startsWith("+") ? number.slice(1) : number.startsWith("0") ? `359${number.slice(1)}` : number;
  return /^[1-9]\d{6,14}$/.test(digits) ? `+${digits}` : null;
}

export function emailAddress(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  return /^[^\s@?#%,;<>\\]+@[^\s@?#%,;<>\\]+\.[^\s@?#%,;<>\\]+$/u.test(value) &&
    !Array.from(value).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) ? value : null;
}

export function mailtoHref(raw: unknown): string | null {
  const email = emailAddress(raw);
  return email ? `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}` : null;
}

export function viberNumber(raw: string): string | null {
  const match = /^viber:\/\/chat\?number=([^&#]+)$/i.exec(raw);
  if (!match) return null;
  try { return internationalNumber(decodeURIComponent(match[1])); } catch { return null; }
}

export function resolveSocialUrl(platform: string, raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = raw.trim();
  if (platform === "whatsapp" || platform === "viber") {
    const direct = platform === "viber" && /^viber:/i.test(value) ? viberNumber(value) : null;
    const number = direct ?? internationalNumber(value);
    if (number) return platform === "whatsapp" ? `https://wa.me/${number.slice(1)}` : `viber://chat?number=${encodeURIComponent(number)}`;
    if (/^[+0-9(). -]+$/.test(value) || /^viber:/i.test(value)) return null;
    const web = safeWebUrl(value);
    if (!web) return null;
    // Repair previously saved wa.me domestic numbers from the old editor.
    const wa = /^https?:\/\/(?:www\.)?wa\.me\/(\d+)\/?$/i.exec(web);
    if (platform === "whatsapp" && wa) {
      const normalized = internationalNumber(wa[1]);
      return normalized ? `https://wa.me/${normalized.slice(1)}` : null;
    }
    return web;
  }
  if (Object.prototype.hasOwnProperty.call(prefixes, platform)) {
    const key = platform as keyof typeof prefixes;
    // A dotted username is valid for Snapchat/Revolut; treat bare host only
    // when it clearly looks like a web address to the corresponding service.
    const web = safeWebUrl(value, false);
    if (web) return web;
    const bare = /^(?:www\.)?(?:t\.me|telegram\.me|snapchat\.com|revolut\.me|revolut\.com)\//i.test(value) ? safeWebUrl(value) : null;
    if (bare) return bare;
    const username = value.replace(/^@/, "");
    return /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(username) ? prefixes[key] + encodeURIComponent(username) : null;
  }
  return safeWebUrl(value);
}

export const hasSocialLinks = (links: Record<string, string>) =>
  SOCIAL_PLATFORMS.some(platform => resolveSocialUrl(platform, links[platform]) !== null);
