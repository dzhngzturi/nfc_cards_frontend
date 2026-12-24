import { resolveSocialUrl, viberNumber } from "../publicCard/links";

type AutoSocial = "whatsapp" | "viber" | "telegram" | "snapchat" | "revolut";
const prefixes = {
  telegram: "https://t.me/",
  snapchat: "https://www.snapchat.com/add/",
  revolut: "https://revolut.me/",
} as const;

export const isAutoSocial = (key: string): key is AutoSocial =>
  ["whatsapp", "viber", ...Object.keys(prefixes)].includes(key);

export function socialDisplayValue(key: string, stored: string): string {
  const value = stored.trim();
  if (key === "whatsapp") {
    const normalized = resolveSocialUrl(key, value);
    const match = normalized?.match(/^https:\/\/wa\.me\/(\d+)$/);
    return match ? `+${match[1]}` : value;
  }
  if (key === "viber") return viberNumber(value) ?? value;
  if (Object.prototype.hasOwnProperty.call(prefixes, key)) {
    const prefix = prefixes[key as keyof typeof prefixes];
    if (value.toLowerCase().startsWith(prefix)) {
      const username = value.slice(prefix.length);
      if (/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(username)) return username;
    }
  }
  return value;
}

export function socialSaveValue(key: string, input: string): string {
  if (!input.trim()) return "";
  const href = resolveSocialUrl(key, input);
  if (!href) throw new Error(`Въведи валидна връзка за „${key}“.`);
  return href;
}

// Shorten saved links only, not the current keystrokes or pasted URL.
export function socialInputValue(key: string, draft: string, baseline: string): string {
  return draft === baseline ? socialDisplayValue(key, baseline) : draft;
}
