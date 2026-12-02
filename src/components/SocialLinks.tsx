import React from "react";
import {
  FaLinkedin,
  FaInstagram,
  FaFacebook,
  FaTwitter,
  FaTiktok,
  FaWhatsapp,
  FaViber,
  FaTelegramPlane,
  FaSnapchatGhost,
} from "react-icons/fa";
import { SiRevolut } from "react-icons/si";
import { trackCardEvent } from "../utils/track";

type SocialPlatform =
  | "linkedin"
  | "instagram"
  | "facebook"
  | "twitter"
  | "tiktok"
  | "whatsapp"
  | "viber"
  | "telegram"
  | "snapchat"
  | "revolut";

type SocialLinksProps = {
  uid?: string;
  links: Partial<Record<SocialPlatform, string>> & {
    [key: string]: string | undefined;
  };
};

const normalizeUrl = (raw?: string) => {
  const value = (raw || "").trim();

  if (!value) return "";

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `https://${value}`;
};

const normalizePhone = (raw: string) => {
  const value = raw.trim();

  if (!value) return "";

  const digits = value.replace(/\D/g, "");

  if (!digits) return "";

  if (value.startsWith("+")) {
    return `+${digits}`;
  }

  if (digits.startsWith("00")) {
    return `+${digits.slice(2)}`;
  }

  if (digits.startsWith("0")) {
    return `+359${digits.slice(1)}`;
  }

  return `+${digits}`;
};

const resolveSocialUrl = (platform: SocialPlatform, raw?: string) => {
  const value = (raw || "").trim();

  if (!value) return "";

  if (platform === "viber") {
    if (/^viber:\/\/chat\?number=/i.test(value)) {
      return value;
    }

    const number = normalizePhone(value);

    return number ? `viber://chat?number=${encodeURIComponent(number)}` : "";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  switch (platform) {
    case "whatsapp": {
      const number = normalizePhone(value).replace(/\D/g, "");

      return number ? `https://wa.me/${number}` : "";
    }

    case "telegram":
      return `https://t.me/${encodeURIComponent(value.replace(/^@/, ""))}`;

    case "snapchat":
      return `https://www.snapchat.com/add/${encodeURIComponent(
        value.replace(/^@/, ""),
      )}`;

    case "revolut":
      return `https://revolut.me/${encodeURIComponent(
        value.replace(/^@/, ""),
      )}`;

    default:
      return normalizeUrl(value);
  }
};

const socialItems = [
  {
    key: "linkedin",
    label: "LinkedIn",
    Icon: FaLinkedin,
    className: "bg-blue-700 hover:bg-blue-800",
  },
  {
    key: "instagram",
    label: "Instagram",
    Icon: FaInstagram,
    className:
      "bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700",
  },
  {
    key: "facebook",
    label: "Facebook",
    Icon: FaFacebook,
    className: "bg-blue-500 hover:bg-blue-600",
  },
  {
    key: "tiktok",
    label: "TikTok",
    Icon: FaTiktok,
    className: "bg-black hover:bg-gray-800",
  },
  {
    key: "twitter",
    label: "Twitter / X",
    Icon: FaTwitter,
    className: "bg-blue-400 hover:bg-blue-500",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    Icon: FaWhatsapp,
    className: "bg-[#25D366] hover:bg-[#1ebe5b]",
  },
  {
    key: "viber",
    label: "Viber",
    Icon: FaViber,
    className: "bg-[#7360F2] hover:bg-[#6250D5]",
  },
  {
    key: "telegram",
    label: "Telegram",
    Icon: FaTelegramPlane,
    className: "bg-[#229ED9] hover:bg-[#168bc4]",
  },
  {
    key: "snapchat",
    label: "Snapchat",
    Icon: FaSnapchatGhost,
    className: "bg-[#FFFC00] text-black hover:bg-[#eee900]",
  },
  {
    key: "revolut",
    label: "Revolut",
    Icon: SiRevolut,
    className: "bg-[#191C1F] hover:bg-[#34383d]",
  },
] as const;

const SocialLinks: React.FC<SocialLinksProps> = ({ uid, links }) => {
  const openAndTrack = (platform: SocialPlatform, raw?: string) => {
    const href = resolveSocialUrl(platform, raw);

    if (!href) return;

    if (uid) {
      trackCardEvent(uid, `click_social_${platform}`);
    }

    if (platform === "viber") {
      window.location.assign(href);
      return;
    }

    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
      {socialItems.map(({ key, label, Icon, className }) => {
        const value = links?.[key];

        if (!value?.trim()) return null;

        return (
          <button
            key={key}
            type="button"
            onClick={() => openAndTrack(key, value)}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition ${className}`}
            aria-label={label}
            title={label}
          >
            <Icon size={20} />
          </button>
        );
      })}
    </div>
  );
};

export default SocialLinks;
