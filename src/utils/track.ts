import api from "../api/client";

const getSessionId = () => {
  const key = "card_session_id";
  let v = localStorage.getItem(key);
  if (!v) {
    v = (crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).toString();
    localStorage.setItem(key, v);
  }
  return v;
};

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
    const { device, os, browser } = getUAInfo();
    await api.post(`/public/cards/${uid}/events`, {
      event,
      session_id: getSessionId(),
      page: window.location.pathname,
      device,
      os,
      browser,
      referrer: document.referrer || null,
      ...(extra ?? {}),
    });
  } catch {
    // analytics не трябва да чупи UX
  }
}
