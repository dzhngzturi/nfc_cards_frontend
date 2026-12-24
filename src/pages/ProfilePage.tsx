// src/pages/ProfilePage.tsx

import React, { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/auth";
import { useProfileEditor } from "../hooks/useProfileEditor";
import {
  profileNameLocked,
  type ProfileMode,
  type ProfileMediaKind,
} from "../features/profile/profileState";
import {
  isAutoSocial,
  socialDisplayValue,
} from "../features/profile/socialDraft";
import { resolveAssetUrl } from "@/utils/assetUrl";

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
import { validateImageFile } from "@/utils/imageOptimization";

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

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  return user ? <ProfileEditor key={user.id} ownerId={user.id} /> : null;
};

function ProfileEditor({ ownerId }: { ownerId: number }) {
  const {
    editor,
    loading,
    loadError,
    operation,
    gate,
    retryLoad,
    changeField: handleChange,
    changeMode: handleModeChange,
    changeSocial: handleSocialChange,
    save,
    upload,
    remove,
  } = useProfileEditor(ownerId);
  const [dragAvatar, setDragAvatar] = useState(false);
  const [dragCover, setDragCover] = useState(false);
  const [pendingImage, setPendingImage] = useState<{
    file: File;
    variant: ProfileMediaKind;
    imageUrl: string;
  } | null>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);
  const avatarRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      const currentUrl = imagePreviewUrlRef.current;
      imagePreviewUrlRef.current = null;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, []);

  const busy = operation !== null || pendingImage !== null;
  const saving = operation === "save";
  const uploadingAvatar = operation === "avatar-upload";
  const uploadingCover = operation === "cover-upload";
  const removingAvatar = operation === "avatar-remove";
  const removingCover = operation === "cover-remove";

  const openImageEditor = (file: File, variant: ProfileMediaKind) => {
    if (gate.isBusy() || imagePreviewUrlRef.current) return;
    try {
      validateImageFile(file);
      const imageUrl = URL.createObjectURL(file);
      imagePreviewUrlRef.current = imageUrl;
      setPendingImage({ file, variant, imageUrl });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Невалидно изображение.",
      );
    }
  };

  const closeImageEditor = (imageUrl: string) => {
    if (imagePreviewUrlRef.current !== imageUrl || gate.isBusy()) return;
    imagePreviewUrlRef.current = null;
    URL.revokeObjectURL(imageUrl);
    setPendingImage(null);
  };

  const handleImageInput = (
    event: React.ChangeEvent<HTMLInputElement>,
    variant: ProfileMediaKind,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) openImageEditor(file, variant);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (imagePreviewUrlRef.current) return;
    void save();
  };

  const removeImage = (kind: ProfileMediaKind) => {
    if (!imagePreviewUrlRef.current) void remove(kind);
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

  if (loadError) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex flex-col gap-3 items-center justify-center text-red-600">
        <p role="alert">{loadError}</p>
        <button
          type="button"
          className="rounded-xl bg-[#111111] px-4 py-2 text-sm text-white"
          onClick={retryLoad}
        >
          Опитай отново
        </button>
      </div>
    );
  }

  if (!editor) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-[#666666]">
        Профилът не е намерен.
      </div>
    );
  }

  const profile = { ...editor.draft, ...editor.media };
  const fullNameLocked = profileNameLocked(editor);
  const avatarSrc = resolveAssetUrl(profile.avatar_url);

  const coverSrc = resolveAssetUrl(profile.cover_image_url);

  const initials =
    profile.full_name

      ?.split(" ")

      .map((x) => x[0])

      .join("") || "U";

  const socials = profile.social_links || {};

  const coverPosition = profile.cover_position ?? 50;

  const avatarPosition = profile.avatar_position ?? 50;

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

          <span
            className={`rounded-full border px-4 py-2 text-xs font-medium ${editor.isPublic ? "border-emerald-300/25 bg-emerald-50 text-emerald-700" : "border-neutral-200 bg-neutral-100 text-neutral-700"}`}
          >
            {editor.isPublic ? "Публичен профил" : "Непубличен профил"}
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

            if (!busy && !gate.isBusy()) setDragCover(true);
          }}
          onDragLeave={(e) => {
            prevent(e);

            setDragCover(false);
          }}
          onDrop={(e) => {
            prevent(e);

            setDragCover(false);

            if (busy || gate.isBusy()) return;

            const file = e.dataTransfer.files?.[0];

            if (file) openImageEditor(file, "cover");
          }}
        >
          {coverSrc ? (
            <div className="absolute inset-0">
              <div
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: `url(${coverSrc})`,

                  backgroundSize: "cover",

                  backgroundRepeat: "no-repeat",

                  backgroundPosition: `50% ${coverPosition}%`,
                }}
              />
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
                  onClick={() => coverRef.current?.click()}
                  disabled={busy}
                  className="px-3 py-1 text-xs rounded shadow border bg-white text-[#262626] border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                >
                  {uploadingCover ? "Uploading..." : "Change cover"}
                </button>

                <button
                  type="button"
                  onClick={() => removeImage("cover")}
                  disabled={busy}
                  className="px-3 py-1 text-xs bg-red-600 text-white rounded shadow hover:bg-red-500"
                >
                  {removingCover ? "Removing..." : "Remove"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="px-3 py-1 text-xs bg-white text-[#171717] rounded shadow hover:bg-slate-50 disabled:opacity-60"
                disabled={busy}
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
            accept="image/png,image/jpeg,image/webp"
            aria-label="Upload cover image"
            disabled={busy}
            onChange={(event) => handleImageInput(event, "cover")}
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

                if (!busy && !gate.isBusy()) setDragAvatar(true);
              }}
              onDragLeave={(e) => {
                prevent(e);

                setDragAvatar(false);
              }}
              onDrop={(e) => {
                prevent(e);

                setDragAvatar(false);

                if (busy || gate.isBusy()) return;

                const file = e.dataTransfer.files?.[0];

                if (file) {
                  openImageEditor(file, "avatar");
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
                disabled={busy}
              >
                {uploadingAvatar ? "Uploading..." : "Upload avatar"}
              </button>

              {avatarSrc && (
                <button
                  type="button"
                  onClick={() => removeImage("avatar")}
                  disabled={busy}
                  className="mt-2 text-xs text-red-500 hover:text-red-600"
                >
                  {removingAvatar ? "Removing..." : "Remove avatar"}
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
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                ref={avatarRef}
                aria-label="Upload avatar image"
                disabled={busy}
                onChange={(event) => handleImageInput(event, "avatar")}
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
                onChange={(e) =>
                  handleModeChange(e.target.value as ProfileMode)
                }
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
                disabled={busy}
                className="rounded-xl bg-[#f3f3f1] px-7 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/10 transition hover:bg-[#333333] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
        </form>
      </div>

      {/* Shared image editor modal */}
      {pendingImage && (
        <ImageEditorModal
          key={pendingImage.imageUrl}
          file={pendingImage.file}
          imageUrl={pendingImage.imageUrl}
          variant={pendingImage.variant}
          onClose={() => closeImageEditor(pendingImage.imageUrl)}
          onSave={async ({ file, position }) => {
            if (imagePreviewUrlRef.current !== pendingImage.imageUrl) {
              throw new Error("Редакторът вече е затворен.");
            }
            await upload(pendingImage.variant, file, position);
            closeImageEditor(pendingImage.imageUrl);
          }}
        />
      )}
    </div>
  );
}

export default ProfilePage;
