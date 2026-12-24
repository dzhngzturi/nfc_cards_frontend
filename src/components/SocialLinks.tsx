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
import { resolveSocialUrl, type SocialPlatform } from "../features/publicCard/links";

type SocialLinksProps = {
  uid?: string;
  links: Record<string, string | undefined>;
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

    if (href.startsWith("viber://chat?number=")) {
      window.location.assign(href);
      return;
    }

    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
      {socialItems.map(({ key, label, Icon, className }) => {
        const value = links?.[key];

        if (!resolveSocialUrl(key, value)) return null;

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
