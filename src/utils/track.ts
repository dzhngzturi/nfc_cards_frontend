import { postCardEvent } from "../api/publicCards";
import { isPublicCardUid } from "../features/publicCard/state";
import { SOCIAL_PLATFORMS } from "../features/publicCard/links";
import { generateUUID } from "./uuid";

let fallbackSessionId: string | null = null;
const getSessionId = () => {
  const key = "card_session_id";
  try {
    const stored = localStorage.getItem(key);
    if (stored && /^[a-zA-Z0-9_-]{1,64}$/.test(stored)) return stored;
    fallbackSessionId ??= generateUUID();
    localStorage.setItem(key, fallbackSessionId);
    return fallbackSessionId;
  } catch {
    return fallbackSessionId ??= generateUUID();
  }
};

const events = new Set([
  "view", "click_call", "click_email", "click_website", "click_save_contact",
  "click_share", "click_leave_contact", "exchange_unlocked", "jumplink_prompt_open",
  "jumplink_continue", ...SOCIAL_PLATFORMS.map(platform => `click_social_${platform}`),
]);

const getUAInfo = () => {
  const ua = navigator.userAgent || "";
  const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
  const device = isMobile ? "mobile" : "desktop";

  const os =
    /Android/i.test(ua) ? "Android" :
      /iPhone|iPad|iPod/i.test(ua) ? "iOS" :
        /Windows/i.test(ua) ? "Windows" :
          /Mac OS X/i.test(ua) ? "macOS" :
            "Other";

  const browser =
    /Chrome\/\d+/i.test(ua) && !/Edg\//i.test(ua) ? "Chrome" :
      /Safari\/\d+/i.test(ua) && !/Chrome\/\d+/i.test(ua) ? "Safari" :
        /Firefox\/\d+/i.test(ua) ? "Firefox" :
          /Edg\/\d+/i.test(ua) ? "Edge" :
            "Other";

  return { device, os, browser };
};

export async function trackCardEvent(
  uid: string,
  event: string,
  extra?: { social_key?: string }
) {
  try {
    if (!isPublicCardUid(uid)) return;
    const normalized = event === "click_social" && extra?.social_key ? `click_social_${extra.social_key}` : event;
    if (!events.has(normalized) || (extra?.social_key && normalized !== `click_social_${extra.social_key}`)) return;
    const { device, os, browser } = getUAInfo();
    let referrer: string | null = null;
    try {
      const url = new URL(document.referrer);
      referrer = `${url.origin}${url.pathname}`.slice(0, 255);
    } catch { /* no referrer */ }
    await postCardEvent(uid, {
      event: normalized,
      session_id: getSessionId(),
      page: window.location.pathname.slice(0, 128),
      device,
      os,
      browser,
      referrer,
      ...(extra ?? {}),
    });
  } catch {
    // analytics не трябва да чупи UX
  }
}
