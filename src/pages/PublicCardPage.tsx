// src/pages/PublicCardPage.tsx

import React, { useEffect, useRef, useState } from "react";

import { useParams } from "react-router-dom";

import api from "../api/client";

import LeaveContactModal from "../components/LeaveContactModal";

import ContactThankYou from "../components/ContactThankYou";

import ShareButton from "../components/ShareButton";

import SocialLinks from "../components/SocialLinks";

import GenerateQRCode from "../components/GenerateQRCode";

import {
  Download,
  Phone,
  Repeat2,
  UserPlus,
  Mail,
  Globe,
  ArrowUpRight,
} from "lucide-react";

import { trackCardEvent } from "../utils/track";

type SocialLinksMap = {
  linkedin?: string;

  instagram?: string;

  facebook?: string;

  twitter?: string;

  tiktok?: string;

  [key: string]: string | undefined;
};

type Mode = "standard" | "exchange" | "connect" | "jumplink";

type PublicProfile = {
  full_name: string;

  job_title: string | null;

  company: string | null;

  phone: string | null;

  email: string | null;

  website: string | null;

  bio: string | null;

  social_links: SocialLinksMap | null;

  mode?: Mode | "direct"; // legacy safety

  jumplink_url?: string | null;

  avatar_url?: string | null;

  cover_image_url?: string | null;

  avatar_position?: number | null; // 0–100

  cover_position?: number | null; // 0–100
};

type PublicCard = {
  uid: string;

  label?: string | null;

  status?: string | null;
};

type PublicCardResponse = {
  card?: PublicCard;

  profile: PublicProfile | null;
};

const resolveImageUrl = (raw?: string | null): string | null => {
  if (!raw) return null;

  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:")
  ) {
    return raw;
  }

  const apiBase = api.defaults.baseURL || "";

  const backendBase = apiBase.replace(/\/api\/?$/, "");

  const clean = raw.replace(/^\/+/, "").replace(/^storage\//, "");

  return `${backendBase}/storage/${clean}`;
};

const normalizeUrl = (raw: string) => {
  const trimmed = (raw || "").trim();

  if (!trimmed) return "";

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
    return trimmed;

  return `https://${trimmed}`;
};

/**

 * ✅ Заключва body scroll когато има overlay (modal/prompt/thankyou)

 * - Fix за iOS: използваме position: fixed + top = -scrollY

 * - Връщаме scroll-а обратно при close

 */

function useLockBodyScroll(lock: boolean) {
  const scrollYRef = useRef(0);

  useEffect(() => {
    const body = document.body;

    if (!lock) return;

    scrollYRef.current = window.scrollY || window.pageYOffset || 0;

    body.style.position = "fixed";

    body.style.top = `-${scrollYRef.current}px`;

    body.style.left = "0";

    body.style.right = "0";

    body.style.width = "100%";

    body.style.overflow = "hidden";

    body.style.touchAction = "none";

    return () => {
      const y = scrollYRef.current;

      body.style.position = "";

      body.style.top = "";

      body.style.left = "";

      body.style.right = "";

      body.style.width = "";

      body.style.overflow = "";

      body.style.touchAction = "";

      window.scrollTo(0, y);
    };
  }, [lock]);
}

const PublicCardPage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>();
  return <PublicCardContent key={uid} uid={uid} />;
};

const PublicCardContent: React.FC<{ uid?: string }> = ({ uid }) => {
  const [data, setData] = useState<PublicCardResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [notFound, setNotFound] = useState(false);

  const [coverFailed, setCoverFailed] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [showThankYou, setShowThankYou] = useState(false);

  // Exchange unlock only in THIS session (след submit)

  const [exchangeUnlocked, setExchangeUnlocked] = useState(false);

  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  // Заключваме режима от първото зареждане (да не “пада” на standard)

  const [initialMode, setInitialMode] = useState<Mode>("standard");

  // Jumplink prompt (само при клик)

  const [showJumplinkPrompt, setShowJumplinkPrompt] = useState(false);

  const [jumplinkUrl, setJumplinkUrl] = useState<string | null>(null);

  // ✅ LOCK BODY SCROLL при overlays

  const anyOverlayOpen = isModalOpen || showThankYou || showJumplinkPrompt;

  useLockBodyScroll(anyOverlayOpen);

  // helper: safe track

  const track = (event: string) => {
    if (!uid) return;

    trackCardEvent(uid, event);
  };

  useEffect(() => {
    if (!uid) return;

    let active = true;
    const controller = new AbortController();

    api
      .get<PublicCardResponse>(`/public/cards/${uid}`, {
        signal: controller.signal,
      })
      .then((res) => {
        if (!active) return;
        const p = res.data.profile;
        const mode: Mode =
          p?.mode === "direct" ? "exchange" : p?.mode || "standard";

        setInitialMode(mode);
        setJumplinkUrl(
          mode === "jumplink" && p?.jumplink_url
            ? normalizeUrl(p.jumplink_url)
            : null,
        );
        setData(res.data);
        if (mode === "exchange" && res.data.card && p) {
          setIsModalOpen(true);
        }
        trackCardEvent(uid, "view");
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [uid]);

  const profileUrl = uid
    ? `${window.location.origin}/card/${uid}`
    : window.location.href;

  const handleLeaveContactSubmit = async (
    lead: Parameters<
      React.ComponentProps<typeof LeaveContactModal>["onSubmit"]
    >[0],
  ) => {
    if (!uid) return;

    try {
      await api.post(`/public/cards/${uid}/lead`, {
        name: lead.name,

        phone: lead.phone,

        email: lead.email || null,

        message: lead.message || null,
      });

      setExchangeUnlocked(true);

      setIsModalOpen(false);

      setShowThankYou(true);

      track("exchange_unlocked");
    } catch {
      alert("Грешка при запазване на контакта.");

      throw "Грешка при запазване на контакта.";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f0f4f0] py-6 px-4">
        <div className="mx-auto max-w-[810px] overflow-hidden rounded-[28px] border border-gray-200 bg-white shadow-sm animate-pulse">
          {/* Корица */}
          <div className="h-48 sm:h-60 bg-gray-200" />

          <div className="relative px-6 pb-8">
            {/* Профилна снимка */}
            <div className="-mt-12 mb-6 h-24 w-24 rounded-full border-4 border-white bg-gray-200 shadow-sm" />

            {/* Име и информация */}
            <div className="mb-3 h-8 w-52 max-w-full rounded-lg bg-gray-200" />
            <div className="mb-2 h-4 w-36 rounded bg-gray-200" />
            <div className="mb-8 h-4 w-44 rounded bg-gray-100" />

            {/* Социални мрежи */}
            <div className="mb-8 flex flex-wrap gap-3">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-14 w-14 rounded-full bg-gray-200"
                />
              ))}
            </div>

            {/* Бутони */}
            <div className="mb-3 h-12 rounded-xl bg-gray-200" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-11 rounded-xl bg-gray-100" />
              <div className="h-11 rounded-xl bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !data || !data.card) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="max-w-md w-full text-center px-6">
          <div className="text-2xl font-semibold text-slate-100 mb-3">
            Визитката не е достъпна
          </div>

          <p className="text-sm text-slate-400">
            Тази NFC/QR карта не е активна или не може да бъде намерена.
          </p>
        </div>
      </div>
    );
  }

  if (!data.profile) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="max-w-md w-full text-center px-6">
          <div className="text-2xl font-semibold text-slate-100 mb-3">
            Няма намерен профил
          </div>

          <p className="text-sm text-slate-400 mb-2">
            Тази карта е валидна, но все още няма попълнен профил.
          </p>

          <p className="text-xs text-slate-500">
            UID: <span className="font-mono">{data.card.uid}</span>
          </p>
        </div>
      </div>
    );
  }

  const { card, profile } = data;

  const mode = initialMode;

  const isConnect = mode === "connect";

  const isExchange = mode === "exchange";

  const isJumplink = mode === "jumplink";

  const isStandard = mode === "standard";

  const exchangeLocked = isExchange && !exchangeUnlocked;

  const avatarSrc = resolveImageUrl(profile.avatar_url);

  const coverSrc = resolveImageUrl(profile.cover_image_url ?? null);

  const coverPosition = profile.cover_position ?? 50;

  const avatarPosition = profile.avatar_position ?? 50;

  const initials = profile.full_name?.trim()?.charAt(0)?.toUpperCase() || "?";

  const socials = profile.social_links || {};

  const openLink = (url?: string | null) => {
    if (!url) return;

    window.open(normalizeUrl(url), "_blank");
  };

  // ✅ vCard: TITLE + ORG + N за iOS

  const saveContact = () => {
    const fullName = (profile.full_name || "").trim();

    const company = (profile.company || "").trim();

    const parts = fullName.split(/\s+/).filter(Boolean);

    const firstName = parts.slice(0, -1).join(" ") || parts[0] || "";

    const lastName = parts.length > 1 ? parts[parts.length - 1] : "";

    const lines: string[] = [
      "BEGIN:VCARD",

      "VERSION:3.0",

      `N:${lastName};${firstName};;;`,

      `FN:${fullName || company || "Contact"}`,

      company ? `ORG:${company}` : "",

      profile.job_title ? `TITLE:${profile.job_title}` : "",

      profile.phone ? `TEL;TYPE=CELL:${profile.phone}` : "",

      profile.email ? `EMAIL;TYPE=INTERNET:${profile.email}` : "",

      profile.website ? `URL:${normalizeUrl(profile.website)}` : "",

      profile.bio ? `NOTE:${profile.bio.replace(/\n/g, "\\\n")}` : "",

      "END:VCARD",
    ].filter(Boolean);

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/vcard;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = `${fullName || company || card.uid}.vcf`;

    a.click();

    URL.revokeObjectURL(url);
  };

  /**

   * ✅ Save QR като PNG (1024x1024) с бял фон + padding (quiet zone)

   * Това е най-добрият формат за сканиране и изглежда "като платформи".

   */

  const saveQr = async () => {
    const svg = qrWrapperRef.current?.querySelector("svg");

    if (!svg) return;

    const size = 1024; // финален PNG размер

    const padding = 96; // бяла рамка (quiet zone)

    // clone -> standalone svg

    const cloned = svg.cloneNode(true) as SVGSVGElement;

    cloned.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    // опитваме да вземем правилен viewBox

    const viewBox = cloned.getAttribute("viewBox");

    if (!viewBox) {
      const w = Number(cloned.getAttribute("width")) || 256;

      const h = Number(cloned.getAttribute("height")) || 256;

      cloned.setAttribute("viewBox", `0 0 ${w} ${h}`);
    }

    // махаме width/height за да не пречи на render

    cloned.removeAttribute("width");

    cloned.removeAttribute("height");

    const svgData = new XMLSerializer().serializeToString(cloned);

    const svgBlob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(svgBlob);

    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");

      canvas.width = size;

      canvas.height = size;

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        URL.revokeObjectURL(url);

        return;
      }

      // бял фон

      ctx.fillStyle = "#FFFFFF";

      ctx.fillRect(0, 0, size, size);

      // QR в центъра с padding

      const drawSize = size - padding * 2;

      ctx.drawImage(img, padding, padding, drawSize, drawSize);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            URL.revokeObjectURL(url);

            return;
          }

          const a = document.createElement("a");

          a.href = URL.createObjectURL(blob);

          a.download = `nfc-card-${card.uid}.png`;

          a.click();

          URL.revokeObjectURL(a.href);

          URL.revokeObjectURL(url);
        },

        "image/png",

        1,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);

      alert("Неуспешно генериране на QR изображение.");
    };

    img.src = url;
  };

  return (
    <div
      className="min-h-screen bg-[#edf1ed] text-[#17271d]"
      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
    >
      <main className="mx-auto min-h-screen max-w-[560px] overflow-hidden bg-white shadow-[0_24px_100px_rgba(19,45,27,0.10)] sm:my-8 sm:min-h-0 sm:rounded-[32px] lg:block lg:max-w-[900px]">
        <header className="relative aspect-[21/6] w-full overflow-hidden bg-[#203b2a]">
          {coverSrc && !coverFailed ? (
            <img
              src={coverSrc}
              alt="Корица на профила"
              onError={() => setCoverFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: `50% ${coverPosition}%` }}
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%\_18%,rgba(146,190,152,0.50)\_0%,transparent_46%),linear-gradient(135deg,#13271b,#356347)]" />
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" />

          <span className="absolute right-5 top-5 rounded-full border border-white/30 bg-black/25 px-3.5 py-2 text-[10px] font-bold tracking-[0.18em] text-white backdrop-blur-md">
            DIGITAL CARD
          </span>
        </header>

        <div className="relative px-5 pb-10 sm:px-10 sm:pb-12 lg:px-14 lg:pb-14">
          <div className="relative -mt-8 flex items-end justify-between gap-3 sm:-mt-12 lg:-mt-14">
            <div className="h-24 w-24 shrink-0 rounded-full bg-white p-[5px] shadow-[0_12px_35px_rgba(0,0,0,0.17)] sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#e0eee3] text-4xl font-extrabold text-[#27593a]">
                {avatarSrc && !avatarFailed ? (
                  <img
                    src={avatarSrc}
                    alt={profile.full_name}
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover"
                    style={{ objectPosition: `50% ${avatarPosition}%` }}
                  />
                ) : (
                  initials
                )}
              </div>
            </div>

            <div
              className="mb-2 shrink-0"
              onClickCapture={() => track("click_share")}
            >
              <ShareButton
                url={profileUrl}
                title={profile.full_name}
                text={`Виж дигиталната визитка на ${profile.full_name}`}
                label="Сподели"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#d9e7dc] bg-white px-5 py-2.5 text-sm font-semibold text-[#1d3b2b] shadow-sm transition-all duration-200 hover:border-[#b8d5bf] hover:bg-[#f0f7f1] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f7950] focus-visible:ring-offset-2 active:scale-[0.98]"
              />
            </div>
          </div>

          <section className="mt-7">
            {card.label && (
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#48865b]">
                {card.label}
              </p>
            )}

            <h1 className="break-words text-[31px] font-extrabold leading-[1.13] tracking-[-0.035em] sm:text-[39px]">
              {profile.full_name}
            </h1>

            {profile.job_title && (
              <p className="mt-3 text-[15px] font-bold text-[#36744c]">
                {profile.job_title}
              </p>
            )}

            {profile.company && (
              <p className="mt-1 text-sm text-[#657467]">{profile.company}</p>
            )}

            {profile.bio && (
              <p className="mt-5 whitespace-pre-line text-[14px] leading-[1.85] text-[#657467]">
                {profile.bio}
              </p>
            )}
          </section>

          {!exchangeLocked &&
            !isJumplink &&
            Object.values(socials).some(Boolean) && (
              <section className="mt-6">
                <h2 className="mb-4 text-[17px] font-extrabold tracking-tight">
                  Социални мрежи
                </h2>

                <div className="rounded-[24px] border border-[#e7ede6] bg-[#fcfdfb] px-4 py-5 sm:px-6 [&>div]:!mt-0 [&>div]:!flex-wrap [&>div]:!gap-3 sm:[&>div]:!gap-4 [&_button]:!h-14 [&_button]:!w-14 sm:[&_button]:!h-16 sm:[&_button]:!w-16 [&_button]:!shrink-0 [&_svg]:!h-7 [&_svg]:!w-7 sm:[&_svg]:!h-8 sm:[&_svg]:!w-8">
                  <SocialLinks uid={card.uid} links={socials} />
                </div>
              </section>
            )}

          {exchangeLocked && (
            <p className="mt-6 rounded-2xl border border-[#dce9de] bg-[#f4f9f4] p-4 text-sm leading-6 text-[#386044]">
              Остави контактите си, за да отключиш визитката.
            </p>
          )}

          <section className="mt-8 grid grid-cols-2 gap-3">
            {isConnect ? (
              <button
                onClick={() => {
                  track("click_save_contact");

                  void saveQr();
                }}
                className="col-span-2 flex min-h-[56px] items-center justify-center gap-2 rounded-[18px] bg-[#1d3928] px-4 py-4 text-sm font-bold text-white shadow-[0_9px_22px_rgba(29,57,40,0.15)] transition hover:bg-[#30573d]"
              >
                <Download size={18} /> Изтегли QR код
              </button>
            ) : isJumplink ? (
              <button
                onClick={() => {
                  if (jumplinkUrl) {
                    track("jumplink_prompt_open");

                    setShowJumplinkPrompt(true);
                  }
                }}
                className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-[#1d3928] px-4 py-4 text-sm font-bold text-white"
              >
                Отвори връзката <ArrowUpRight size={18} />
              </button>
            ) : exchangeLocked ? (
              <button
                onClick={() => {
                  track("click_leave_contact");

                  setIsModalOpen(true);
                }}
                className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-[#1d3928] px-4 py-4 text-sm font-bold text-white"
              >
                <UserPlus size={18} /> Остави контакт
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    track("click_save_contact");

                    saveContact();
                  }}
                  className="col-span-2 flex min-h-[56px] items-center justify-center gap-2 rounded-[18px] bg-[#1d3928] px-4 py-4 text-sm font-bold text-white shadow-[0_9px_22px_rgba(29,57,40,0.15)] transition hover:bg-[#30573d]"
                >
                  <Download size={18} /> Запази контакт
                </button>

                {profile.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    onClick={() => track("click_call")}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-[#dce8de] bg-[#f6faf6] px-3 py-3.5 text-sm font-bold text-[#285139]"
                  >
                    <Phone size={17} /> Обади се
                  </a>
                )}

                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    onClick={() => track("click_email")}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-[#dce8de] bg-[#f6faf6] px-3 py-3.5 text-sm font-bold text-[#285139]"
                  >
                    <Mail size={17} /> Имейл
                  </a>
                )}
              </>
            )}
          </section>

          {isConnect && (
            <section className="mt-7 flex flex-col items-center rounded-[26px] border border-[#e6ede6] bg-[#f8faf7] p-6">
              <div
                ref={qrWrapperRef}
                className="flex h-56 w-56 items-center justify-center rounded-2xl bg-white p-3 shadow-sm"
              >
                <GenerateQRCode value={profileUrl} />
              </div>

              <p className="mt-3 text-xs text-[#718074]">
                Сканирай, за да отвориш профила
              </p>
            </section>
          )}

          {(isStandard || (isExchange && !exchangeLocked)) &&
            (profile.phone || profile.email || profile.website) && (
              <section className="mt-10">
                <h2 className="mb-4 text-[17px] font-extrabold tracking-tight">
                  Контакти
                </h2>

                <div className="overflow-hidden rounded-[24px] border border-[#e7ede6] shadow-[0_5px_24px_rgba(20,50,25,0.035)]">
                  {profile.phone && (
                    <a
                      href={`tel:${profile.phone}`}
                      onClick={() => track("click_call")}
                      className="flex items-center gap-4 border-b border-[#edf1eb] p-4 hover:bg-[#f8faf7]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e8f3e9] text-[#2c6946]">
                        <Phone size={19} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-[#87958a]">
                          Телефон
                        </span>

                        <span className="block truncate text-sm font-semibold">
                          {profile.phone}
                        </span>
                      </span>

                      <ArrowUpRight size={17} className="text-[#819385]" />
                    </a>
                  )}

                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      onClick={() => track("click_email")}
                      className="flex items-center gap-4 border-b border-[#edf1eb] p-4 hover:bg-[#f8faf7]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e8f3e9] text-[#2c6946]">
                        <Mail size={19} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-[#87958a]">
                          Имейл
                        </span>

                        <span className="block truncate text-sm font-semibold">
                          {profile.email}
                        </span>
                      </span>

                      <ArrowUpRight size={17} className="text-[#819385]" />
                    </a>
                  )}

                  {profile.website && (
                    <button
                      onClick={() => {
                        track("click_website");

                        openLink(profile.website);
                      }}
                      className="flex w-full items-center gap-4 p-4 text-left hover:bg-[#f8faf7]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e8f3e9] text-[#2c6946]">
                        <Globe size={19} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-[#87958a]">
                          Уебсайт
                        </span>

                        <span className="block truncate text-sm font-semibold">
                          {profile.website}
                        </span>
                      </span>

                      <ArrowUpRight size={17} className="text-[#819385]" />
                    </button>
                  )}
                </div>
              </section>
            )}

          {!isConnect && !isJumplink && !exchangeLocked && (
            <button
              onClick={() => {
                track("click_leave_contact");

                setIsModalOpen(true);
              }}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#dbe8dd] px-5 py-4 text-sm font-bold text-[#285139] hover:bg-[#f5faf5]"
            >
              <Repeat2 size={18} /> Размени контакти
            </button>
          )}

          <footer className="mt-12 border-t border-[#edf1eb] pt-6 text-center text-[11px] tracking-wide text-[#99a59b]">
            Дигитална визитка · NFC & QR
          </footer>
        </div>
      </main>

      {/* Jumplink confirm prompt */}

      {showJumplinkPrompt && jumplinkUrl && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="text-sm font-semibold text-slate-100">
              Отваряне на външна връзка?
            </div>

            <p className="mt-2 text-[11px] text-slate-300">
              Ще бъдеш пренасочен към външен сайт:
            </p>

            <div className="mt-2 text-[11px] font-mono text-sky-300 break-all">
              {jumplinkUrl}
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              <button
                className="px-4 py-2 rounded-lg border border-slate-600 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800"
                onClick={() => setShowJumplinkPrompt(false)}
              >
                Отказ
              </button>

              <button
                className="px-4 py-2 rounded-lg bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
                onClick={() => {
                  track("jumplink_continue");

                  if (jumplinkUrl) window.location.assign(jumplinkUrl);
                }}
              >
                Продължи
              </button>
            </div>
          </div>
        </div>
      )}

      <LeaveContactModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleLeaveContactSubmit}
      />

      <ContactThankYou
        open={showThankYou}
        onClose={() => setShowThankYou(false)}
      />
    </div>
  );
};

export default PublicCardPage;
