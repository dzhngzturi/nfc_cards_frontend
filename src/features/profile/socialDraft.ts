// Existing profile input conversions, kept unchanged for B08.
type AutoSocial = "whatsapp" | "viber" | "telegram" | "snapchat" | "revolut";

const socialPrefixes: Record<AutoSocial, string> = {
  whatsapp: "https://wa.me/",
  viber: "https://viber.me/",
  telegram: "https://t.me/",
  snapchat: "https://www.snapchat.com/add/",
  revolut: "https://revolut.me/",
};

export const isAutoSocial = (key: string): key is AutoSocial =>
  Object.prototype.hasOwnProperty.call(socialPrefixes, key);

// Display only the user-specific portion of previously saved links.
export const socialDisplayValue = (key: string, stored: string): string => {
  const value = (stored || "").trim();
  if (!value || !isAutoSocial(key)) return value;

  if (key === "whatsapp") {
    const match = value.match(/^https?:\/\/(?:www\.)?wa\.me\/(\d+)\/?$/i);
    return match ? `+${match[1]}` : value;
  }

  if (key === "viber") {
    if (value.startsWith("viber://chat?number=")) {
      const encoded = value.split("number=")[1] || "";
      try {
        return decodeURIComponent(encoded);
      } catch {
        return encoded;
      }
    }
    return value;
  }

  const prefix = socialPrefixes[key];
  if (value.toLowerCase().startsWith(prefix.toLowerCase())) {
    try {
      return decodeURIComponent(value.slice(prefix.length));
    } catch {
      return value.slice(prefix.length);
    }
  }
  return value;
};

// Convert user-specific input into a complete link only when saving.
export const socialSaveValue = (key: string, input: string): string => {
  const value = (input || "").trim();
  if (!value || !isAutoSocial(key)) return value;

  if (/^https?:\/\//i.test(value)) return value;

  if (key === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }

  if (key === "viber") {
    if (value.startsWith("viber://")) return value;

    const digits = value.replace(/\D/g, "");
    if (!digits) return "";

    const international = value.startsWith("+")
      ? `+${digits}`
      : digits.startsWith("00")
        ? `+${digits.slice(2)}`
        : digits.startsWith("0")
          ? `+359${digits.slice(1)}`
          : `+${digits}`;

    return `viber://chat?number=${encodeURIComponent(international)}`;
  }

  const username = value.replace(/^@/, "");
  return socialPrefixes[key] + encodeURIComponent(username);
};

