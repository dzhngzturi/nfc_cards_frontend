// src/pages/ProfilePage.tsx

import React, { useCallback, useEffect, useRef, useState } from "react";

import api from "../api/client";

import ImageEditorModal from "../components/ImageEditorModal";

import { Instagram, Facebook, Twitter, Phone, Mail, Globe } from "lucide-react";

import toast from "react-hot-toast";
import {
  FaWhatsapp,
  FaTelegramPlane,
  FaSnapchatGhost,
  FaViber,
} from "react-icons/fa";
import { SiRevolut } from "react-icons/si";

/* ---------------------- TYPES ---------------------- */

type Mode = "standard" | "exchange" | "connect" | "jumplink";

type Profile = {
  id: number;

  full_name: string;

  job_title: string | null;

  company: string | null;

  phone: string | null;

  email: string | null;

  website: string | null;

  bio: string | null;

  social_links: Record<string, string> | null;

  mode: Mode;

  jumplink_url: string | null;

  avatar_url: string | null;

  cover_image_url: string | null;

  avatar_position?: number | null;

  cover_position?: number | null;
};

type UploadResponse = {
  ok?: boolean;

  avatar_url?: string;

  cover_image_url?: string;

  profile?: Profile;
};

/* ------------------ URL RESOLVER ------------------- */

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

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/* ------------------ SOCIAL ICONS ------------------- */

const LinkedInIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M4.98 3.5C4.98 4.88 3.88 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1 4.98 2.12 4.98 3.5zM.22 8h4.56v14H.22V8zM8.4 8h4.38v1.92h.06c.61-1.16 2.1-2.38 4.32-2.38 4.62 0 5.48 3.04 5.48 7v8.46h-4.56v-7.5c0-1.78-.03-4.08-2.49-4.08-2.49 0-2.87 1.94-2.87 3.95v7.63H8.4V8z" />
  </svg>
);

const TikTokIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12.5 2h3.3c.1 1.9 1.6 3.6 3.5 3.8V9c-1.9-.1-3.6-.9-4.8-2.1V15c0 3.3-2.7 6-6 6s-6-2.7-6-6 2.7-6 6-6c.4 0 .8 0 1.2.1v3.3c-.4-.1-.8-.2-1.2-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V2z" />
  </svg>
);

const socialOrder = [
  "linkedin",
  "instagram",
  "facebook",
  "twitter",
  "tiktok",
  "whatsapp",
  "viber",
  "telegram",
  "snapchat",
  "revolut",
] as const;

const getSocialIcon = (key: string) => {
  switch (key) {
    case "linkedin":
      return LinkedInIcon;

    case "instagram":
      return Instagram;

    case "facebook":
      return Facebook;

    case "twitter":
      return Twitter;

    case "tiktok":
      return TikTokIcon;

    case "whatsapp":
      return FaWhatsapp;

    case "viber":
      return FaViber;

    case "telegram":
      return FaTelegramPlane;

    case "snapchat":
      return FaSnapchatGhost;

    case "revolut":
      return SiRevolut;

    default:
      return null;
  }
};

/* ----------- SOCIAL PROFILE INPUT HELPERS ----------- */

type AutoSocial = "whatsapp" | "viber" | "telegram" | "snapchat" | "revolut";

const socialPrefixes: Record<AutoSocial, string> = {
  whatsapp: "https://wa.me/",
  viber: "https://viber.me/",
  telegram: "https://t.me/",
  snapchat: "https://www.snapchat.com/add/",
  revolut: "https://revolut.me/",
};

const isAutoSocial = (key: string): key is AutoSocial =>
  Object.prototype.hasOwnProperty.call(socialPrefixes, key);

// Display only the user-specific portion of previously saved links.
const socialDisplayValue = (key: string, stored: string): string => {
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
const socialSaveValue = (key: string, input: string): string => {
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

/* ======================================================= */

const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [uploadingCover, setUploadingCover] = useState(false);

  const [dragAvatar, setDragAvatar] = useState(false);

  const [dragCover, setDragCover] = useState(false);

  // avatar crop modal

  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  const [showAvatarEditor, setShowAvatarEditor] = useState(false);

  const avatarRef = useRef<HTMLInputElement | null>(null);

  const coverRef = useRef<HTMLInputElement | null>(null);

  // drag на cover позиция (без модал)

  const coverMaskRef = useRef<HTMLDivElement | null>(null);

  const coverDrag = useRef({
    active: false,

    startY: 0,

    startPos: 50,

    height: 1,
  });

  const [editingCoverPosition, setEditingCoverPosition] = useState(false);

  // пазим позицията при старт на "Move cover" за да знаем дали има промяна

  const coverPosOnMoveStartRef = useRef<number | null>(null);

  // пазим pointerId, за да не свършваме drag-а 5 пъти (pointerleave/cancel)

  const activePointerIdRef = useRef<number | null>(null);

  const [fullNameLocked, setFullNameLocked] = useState(false);

  /* ------------------ LOAD PROFILE ------------------ */

  const loadProfile = useCallback((silent = false, signal?: AbortSignal) => {
    return api.get<
        Omit<Profile, "mode"> & {
          mode: Mode | "direct" | null;
        }
      >("/profile", { signal }).then((res) => {

      if (signal?.aborted) return;
      setError(null);
      const p = res.data;

      const mode: Mode =
        p.mode === "direct" ? "exchange" : p.mode || "standard";

      const hasName = !!String(res.data.full_name || "").trim();

      if (hasName) setFullNameLocked(true);

      setProfile({ ...res.data, mode });
    }).catch((err: unknown) => {
      if (signal?.aborted) return;
      console.error("Error loading profile", err);

      setError("Грешка при зареждане на профила.");

      setProfile(null);

      toast.error("Грешка при зареждане на профила.", { id: "profile-load" });
    }).finally(() => {
      if (!silent && !signal?.aborted) setLoading(false);
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadProfile(false, controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  const handleChange = <K extends keyof Profile>(
    field: K,
    value: Profile[K],
  ) => {
    if (!profile) return;

    setProfile({ ...profile, [field]: value });
  };

  const handleModeChange = (next: Mode) => {
    if (!profile) return;

    const updated: Profile = { ...profile, mode: next };

    if (profile.mode === "jumplink" && next !== "jumplink") {
      updated.jumplink_url = null;
    }

    setProfile(updated);
  };

  const handleSocialChange = (key: string, value: string) => {
    if (!profile) return;

    setProfile({
      ...profile,

      social_links: { ...(profile.social_links || {}), [key]: value },
    });
  };

  /* ---------------- SAVE BASIC DATA ----------------- */

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile) return;

    setSaving(true);

    toast.loading("Записване...", { id: "profile-save" });

    try {
      const payload: Partial<Profile> = {
        ...profile,
        social_links: profile.social_links
          ? Object.fromEntries(
              Object.entries(profile.social_links).map(([key, value]) => [
                key,
                socialSaveValue(key, value),
              ]),
            )
          : null,
      };

      await api.put<Profile>("/profile", payload);

      toast.success("Профилът е записан успешно.", { id: "profile-save" });

      await loadProfile(true);
    } catch (err) {
      console.error("Error saving profile", err);

      toast.error("Грешка при записване на профила.", { id: "profile-save" });
    } finally {
      setSaving(false);
    }
  };

  /* -------------------- AVATAR ----------------------- */

  const uploadAvatarFile = async (file: File, position?: number) => {
    const form = new FormData();

    form.append("avatar", file);

    if (typeof position === "number") {
      form.append("position", String(position));
    }

    setUploadingAvatar(true);

    toast.loading("Качване на аватар...", { id: "avatar-upload" });

    try {
      const res = await api.post<UploadResponse>("/profile/avatar", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.profile) setProfile(res.data.profile);

      toast.success("Аватарът е качен.", { id: "avatar-upload" });
    } catch (e) {
      console.error(e);

      toast.error("Неуспешно качване на аватар.", { id: "avatar-upload" });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;

    const file = e.target.files[0];

    setPendingAvatarFile(file);

    setShowAvatarEditor(true);

    e.target.value = "";
  };

  const removeAvatar = async () => {
    if (!profile) return;

    toast.loading("Изтриване на аватар...", { id: "avatar-remove" });

    try {
      const res = await api.delete<UploadResponse>("/profile/avatar");

      if (res.data?.profile) {
        setProfile(res.data.profile);
      } else {
        setProfile({ ...profile, avatar_url: null, avatar_position: null });
      }

      toast.success("Аватарът е изтрит.", { id: "avatar-remove" });
    } catch (e) {
      console.error(e);

      toast.error("Грешка при изтриване на аватар.", { id: "avatar-remove" });
    }
  };

  /* --------------------- COVER ----------------------- */

  const uploadCoverFile = async (file: File) => {
    const form = new FormData();

    form.append("cover", file);

    setUploadingCover(true);

    toast.loading("Качване на cover снимка...", { id: "cover-upload" });

    try {
      const res = await api.post<UploadResponse>("/profile/cover", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.profile) setProfile(res.data.profile);

      toast.success("Cover снимката е качена.", { id: "cover-upload" });
    } catch (e) {
      console.error(e);

      toast.error("Неуспешно качване на cover изображение.", {
        id: "cover-upload",
      });
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;

    const file = e.target.files[0];

    uploadCoverFile(file);

    e.target.value = "";

    setEditingCoverPosition(false);

    coverPosOnMoveStartRef.current = null;
  };

  const removeCover = async () => {
    if (!profile) return;

    toast.loading("Изтриване на cover...", { id: "cover-remove" });

    try {
      const res = await api.delete<UploadResponse>("/profile/cover");

      if (res.data?.profile) {
        setProfile(res.data.profile);
      } else {
        setProfile({ ...profile, cover_image_url: null, cover_position: null });
      }

      toast.success("Cover снимката е изтрита.", { id: "cover-remove" });
    } catch (e) {
      console.error(e);

      toast.error("Грешка при изтриване на cover изображение.", {
        id: "cover-remove",
      });
    } finally {
      setEditingCoverPosition(false);

      coverPosOnMoveStartRef.current = null;
    }
  };

  /* ---- Drag за позиция на cover (само в edit режим) ---------- */

  const startCoverDrag = (e: React.PointerEvent) => {
    if (!editingCoverPosition) return;

    if (!profile || !coverMaskRef.current) return;

    const rect = coverMaskRef.current.getBoundingClientRect();

    coverDrag.current.active = true;

    coverDrag.current.height = rect.height;

    coverDrag.current.startPos = profile.cover_position ?? 50;

    coverDrag.current.startY = e.clientY;

    activePointerIdRef.current = e.pointerId;

    coverMaskRef.current.setPointerCapture(e.pointerId);
  };

  const duringCoverDrag = (e: React.PointerEvent) => {
    if (!editingCoverPosition) return;

    if (!coverDrag.current.active) return;

    if (activePointerIdRef.current !== e.pointerId) return;

    const delta = e.clientY - coverDrag.current.startY;

    const deltaPercent = (delta / coverDrag.current.height) * 100;

    const next = clamp(coverDrag.current.startPos + deltaPercent, 0, 100);

    setProfile((prev) => (prev ? { ...prev, cover_position: next } : prev));
  };

  const endCoverDrag = (e: React.PointerEvent) => {
    if (!editingCoverPosition) return;

    if (!coverDrag.current.active) return;

    if (activePointerIdRef.current !== e.pointerId) return;

    coverDrag.current.active = false;

    activePointerIdRef.current = null;

    // ❌ тук НЕ пускаме toast (иначе ще е spam/dup)
  };

  const prevent = (e: React.SyntheticEvent) => {
    if (e && e.cancelable) e.preventDefault();

    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
  };

  /* ================== RENDER STATES ================== */

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-[#666666]">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-red-600">
        {error}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-[#666666]">
        Профилът не е намерен.
      </div>
    );
  }

  const avatarSrc = resolveImageUrl(profile.avatar_url);

  const coverSrc = resolveImageUrl(profile.cover_image_url);

  const initials =
    profile.full_name

      ?.split(" ")

      .map((x) => x[0])

      .join("") || "U";

  const socials = profile.social_links || {};

  const coverPosition = profile.cover_position ?? 50;

  const avatarPosition = profile.avatar_position ?? 50;


  const toggleCoverMove = () => {
    setEditingCoverPosition((prev) => {
      const next = !prev;

      if (next) {
        // започваме move режим

        coverPosOnMoveStartRef.current = profile.cover_position ?? 50;

        toast.success(
          'Move cover: дръпни нагоре/надолу, после натисни "Done".',

          {
            id: "cover-move-hint",
          },
        );
      } else {
        // приключваме move режим

        const started = coverPosOnMoveStartRef.current;

        const current = profile.cover_position ?? 50;

        if (typeof started === "number" && Math.abs(current - started) >= 0.5) {
          toast.success("Позицията е обновена ✅", { id: "cover-move-done" });
        } else {
          toast.dismiss("cover-move-done");
        }

        toast.dismiss("cover-move-hint");

        coverPosOnMoveStartRef.current = null;
      }

      return next;
    });
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-transparent px-0 py-4 text-[#171717] sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#111111]">
              NFC Cards / Account
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#171717]">
              Моят профил
            </h1>

            <p className="mt-2 text-sm text-[#666666]">
              Управлявай информацията и снимките, които се показват на
              дигиталната ти визитка.
            </p>
          </div>

          <span className="rounded-full border border-emerald-300/25 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-700">
            Публичен профил
          </span>
        </div>

        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#262626]">Корица</h2>

          <span className="text-xs text-[#737373]">
            Пропорция 21:6 · позиция от настройките
          </span>
        </div>

        {/* ================= COVER IMAGE SECTION ================= */}

        <div
          className={`relative w-full aspect-[21/6] rounded-2xl overflow-hidden border mb-8 shadow-sm transition

            ${dragCover ? "border-[#111111] bg-[#f2f2f0]" : "border-[#e5e5e3] bg-white"}`}
          onDragOver={(e) => {
            prevent(e);

            if (!uploadingCover) setDragCover(true);
          }}
          onDragLeave={(e) => {
            prevent(e);

            setDragCover(false);
          }}
          onDrop={(e) => {
            prevent(e);

            setDragCover(false);

            if (uploadingCover) return;

            const file = e.dataTransfer.files?.[0];

            if (file) uploadCoverFile(file);
          }}
        >
          {coverSrc ? (
            <div
              ref={coverMaskRef}
              className={`absolute inset-0 ${editingCoverPosition ? "cursor-grab" : "cursor-default"}`}
              style={{ touchAction: editingCoverPosition ? "none" : "auto" }}
              onPointerDown={editingCoverPosition ? startCoverDrag : undefined}
              onPointerMove={editingCoverPosition ? duringCoverDrag : undefined}
              onPointerUp={editingCoverPosition ? endCoverDrag : undefined}
              onPointerCancel={editingCoverPosition ? endCoverDrag : undefined}
            >
              <div
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: `url(${coverSrc})`,

                  backgroundSize: "cover",

                  backgroundRepeat: "no-repeat",

                  backgroundPosition: `50% ${coverPosition}%`,
                }}
              />

              {editingCoverPosition && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] px-3 py-1 rounded-full bg-black/60 text-white">
                  Drag нагоре/надолу, после натисни "Done".
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#666666] text-sm px-4 text-center">
              Drop image here или използвай бутона по-долу
            </div>
          )}

          <div className="absolute bottom-3 right-3 flex gap-2">
            {coverSrc ? (
              <>
                <button
                  type="button"
                  onClick={toggleCoverMove}
                  className={`px-3 py-1 text-xs rounded shadow border ${
                    editingCoverPosition
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#262626] border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {editingCoverPosition ? "Done" : "Move cover"}
                </button>

                <button
                  type="button"
                  onClick={removeCover}
                  className="px-3 py-1 text-xs bg-red-600 text-white rounded shadow hover:bg-red-500"
                >
                  Remove
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="px-3 py-1 text-xs bg-white text-[#171717] rounded shadow hover:bg-slate-50 disabled:opacity-60"
                disabled={uploadingCover}
              >
                {uploadingCover ? "Uploading..." : "Upload cover"}
              </button>
            )}
          </div>

          <label htmlFor="coverUpload" className="sr-only">
            Upload cover image
          </label>

          <input
            id="coverUpload"
            name="coverUpload"
            type="file"
            ref={coverRef}
            className="hidden"
            accept="image/*"
            aria-label="Upload cover image"
            onChange={handleCoverUpload}
          />
        </div>

        {/* ================= MAIN FORM ================= */}

        <form
          onSubmit={handleSave}
          className="grid gap-6 lg:grid-cols-[290px,1fr]"
        >
          {/* LEFT CARD */}

          <section className="rounded-3xl border border-[#e5e5e3] bg-white px-5 py-6 shadow-sm">
            <h2 className="mb-5 text-base font-semibold text-[#171717]">
              Profile
            </h2>

            <div
              className={`flex flex-col items-center text-center p-3 rounded-xl border transition ${
                dragAvatar
                  ? "border-[#111111] bg-[#f3f3f1]"
                  : "border-transparent"
              }`}
              onDragOver={(e) => {
                prevent(e);

                if (!uploadingAvatar) setDragAvatar(true);
              }}
              onDragLeave={(e) => {
                prevent(e);

                setDragAvatar(false);
              }}
              onDrop={(e) => {
                prevent(e);

                setDragAvatar(false);

                if (uploadingAvatar) return;

                const file = e.dataTransfer.files?.[0];

                if (file) {
                  setPendingAvatarFile(file);

                  setShowAvatarEditor(true);
                }
              }}
            >
              <div className="mb-4 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[#e5e5e3] bg-[#f7f7f5] text-[#171717] shadow-xl">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    className="w-full h-full object-cover pointer-events-none"
                    alt="avatar"
                    style={{ objectPosition: `50% ${avatarPosition}%` }}
                  />
                ) : (
                  <span className="text-xl">{initials}</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => avatarRef.current?.click()}
                className="text-xs font-semibold text-[#111111] hover:text-[#444444] disabled:opacity-60"
                disabled={uploadingAvatar}
              >
                {uploadingAvatar ? "Uploading..." : "Upload avatar"}
              </button>

              {avatarSrc && (
                <button
                  type="button"
                  onClick={removeAvatar}
                  className="mt-2 text-xs text-red-500 hover:text-red-600"
                >
                  Remove avatar
                </button>
              )}

              <p className="mt-3 text-center text-[11px] text-[#666666]">
                Можеш да качиш снимка и чрез drag & drop в този блок.
              </p>

              <label htmlFor="avatarUpload" className="sr-only">
                Upload avatar image
              </label>

              <input
                id="avatarUpload"
                name="avatarUpload"
                type="file"
                accept="image/*"
                className="hidden"
                ref={avatarRef}
                aria-label="Upload avatar image"
                onChange={handleAvatarUpload}
              />
            </div>

            <hr className="my-6 border-[#e5e5e3]" />

            {/* Mode selector */}

            <div>
              <label
                htmlFor="profileMode"
                className="mb-2 block text-xs font-medium text-[#666666]"
              >
                Card mode
              </label>

              <select
                id="profileMode"
                name="mode"
                className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                value={profile.mode}
                onChange={(e) => handleModeChange(e.target.value as Mode)}
              >
                <option value="standard">Standard</option>

                <option value="exchange">Exchange</option>

                <option value="connect">Connect</option>

                <option value="jumplink">Jumplink</option>
              </select>

              {profile.mode === "jumplink" && (
                <>
                  <label htmlFor="jumplinkUrl" className="sr-only">
                    Jumplink URL
                  </label>

                  <input
                    id="jumplinkUrl"
                    name="jumplink_url"
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    className="mt-2 w-full w-full rounded-xl border border-[#e5e5e3] bg-white px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-300"
                    placeholder="https://landing.com"
                    value={profile.jumplink_url || ""}
                    onChange={(e) =>
                      handleChange("jumplink_url", e.target.value)
                    }
                  />
                </>
              )}

              {profile.mode === "exchange" && (
                <p className="mt-2 text-[11px] text-[#666666]">
                  Exchange режим: клиентът първо оставя контакт, после вижда
                  твоите контакти.
                </p>
              )}
            </div>
          </section>

          {/* RIGHT SIDE */}

          <section className="space-y-7 rounded-3xl border border-[#e5e5e3] bg-white px-5 py-7 shadow-sm sm:px-8">
            {/* Basic info */}

            <div>
              <h2 className="text-base font-semibold text-[#171717]">
                Basic information
              </h2>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className="sr-only">
                    Full name
                  </label>

                  <input
                    id="fullName"
                    name="full_name"
                    autoComplete="name"
                    className={[
                      "w-full rounded-xl border border-[#e5e5e3] bg-white px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 focus:border-[#111111]",

                      fullNameLocked
                        ? "bg-[#f2f2f0] text-[#666666] cursor-not-allowed"
                        : "",
                    ].join(" ")}
                    placeholder="Full name"
                    value={profile.full_name || ""}
                    disabled={fullNameLocked}
                    title={
                      fullNameLocked
                        ? "Името е зададено от админ и не може да се променя."
                        : ""
                    }
                    onChange={(e) => handleChange("full_name", e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="jobTitle" className="sr-only">
                    Job title
                  </label>

                  <input
                    id="jobTitle"
                    name="job_title"
                    autoComplete="organization-title"
                    className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                    placeholder="Job title"
                    value={profile.job_title || ""}
                    onChange={(e) => handleChange("job_title", e.target.value)}
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="company" className="sr-only">
                  Company
                </label>

                <input
                  id="company"
                  name="company"
                  autoComplete="organization"
                  className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                  placeholder="Company"
                  value={profile.company || ""}
                  onChange={(e) => handleChange("company", e.target.value)}
                />
              </div>
            </div>

            {/* Contacts */}

            <div>
              <h2 className="text-base font-semibold text-[#171717]">
                Contact details
              </h2>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
                    <Phone size={16} />
                  </span>

                  <label htmlFor="phone" className="sr-only">
                    Phone
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 py-2.5 pl-10 pr-3 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                    placeholder="Phone"
                    value={profile.phone || ""}
                    onChange={(e) => handleChange("phone", e.target.value)}
                  />
                </div>

                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
                    <Mail size={16} />
                  </span>

                  <label htmlFor="publicEmail" className="sr-only">
                    Public email
                  </label>

                  <input
                    id="publicEmail"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 py-2.5 pl-10 pr-3 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                    placeholder="Public email"
                    value={profile.email || ""}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                </div>
              </div>

              <div className="relative mt-4">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
                  <Globe size={16} />
                </span>

                <label htmlFor="website" className="sr-only">
                  Website
                </label>

                <input
                  id="website"
                  name="website"
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 py-2.5 pl-10 pr-3 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                  placeholder="Website"
                  value={profile.website || ""}
                  onChange={(e) => handleChange("website", e.target.value)}
                />
              </div>
            </div>

            {/* Social links */}

            <div>
              <h2 className="text-base font-semibold text-[#171717]">
                Social links
              </h2>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {socialOrder.map((s) => {
                  const Icon = getSocialIcon(s);

                  const inputId = `social-${s}`;

                  const labelText = `${s} profile link`;

                  return (
                    <div key={s} className="relative">
                      {Icon ? (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
                          <Icon size={16} />
                        </span>
                      ) : null}

                      <label htmlFor={inputId} className="sr-only">
                        {labelText}
                      </label>

                      <input
                        id={inputId}
                        name={`social_links.${s}`}
                        type={isAutoSocial(s) ? "text" : "url"}
                        inputMode={
                          s === "whatsapp" || s === "viber"
                            ? "tel"
                            : isAutoSocial(s)
                              ? "text"
                              : "url"
                        }
                        autoComplete="off"
                        className="w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 py-2.5 pl-10 pr-3 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                        placeholder={
                          s === "whatsapp" || s === "viber"
                            ? "+359 89 200 7150"
                            : isAutoSocial(s)
                              ? "Потребителско име"
                              : s
                        }
                        value={socialDisplayValue(s, socials[s] || "")}
                        onChange={(e) => handleSocialChange(s, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bio */}

            <div>
              <label htmlFor="bio" className="sr-only">
                Short bio
              </label>

              <textarea
                id="bio"
                name="bio"
                className="min-h-[120px] w-full rounded-xl border border-[#e5e5e3] bg-[#f7f7f5]/70 px-3 py-3 text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                placeholder="Short bio..."
                value={profile.bio || ""}
                onChange={(e) => handleChange("bio", e.target.value)}
              />
            </div>

            <div className="flex justify-end border-t border-[#e5e5e3] pt-6">
              <button
                disabled={saving}
                className="rounded-xl bg-[#f3f3f1] px-7 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/10 transition hover:bg-[#333333] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
        </form>
      </div>

      {/* Avatar editor modal */}

      {showAvatarEditor && pendingAvatarFile && (
        <ImageEditorModal
          file={pendingAvatarFile}
          variant="avatar"
          onClose={() => {
            setShowAvatarEditor(false);

            setPendingAvatarFile(null);

            toast("Отказано.", { icon: "✖️", id: "avatar-edit-cancel" });
          }}
          onSave={async ({ file, position }) => {
            await uploadAvatarFile(file, position);

            setShowAvatarEditor(false);

            setPendingAvatarFile(null);
          }}
        />
      )}
    </div>
  );
};

export default ProfilePage;
