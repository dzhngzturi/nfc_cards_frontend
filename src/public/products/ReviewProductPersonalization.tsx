import React from "react";
import { Check, ImagePlus, Link2, ShoppingBag, X } from "lucide-react";

type Platform = "google-tripadvisor" | "instagram" | "facebook";
type Props = { platform: Platform; productName: string; productImage: string };
const fields: Record<
  Platform,
  { label: string; placeholder: string; hosts: string[] }
> = {
  "google-tripadvisor": {
    label: "Линк към Google Maps или TripAdvisor",
    placeholder: "https://maps.google.com/...",
    hosts: [
      "google.com",
      "goo.gl",
      "maps.app.goo.gl",
      "tripadvisor.com",
      "tripadvisor.",
    ],
  },
  instagram: {
    label: "Линк към Instagram профил",
    placeholder: "https://www.instagram.com/yourbusiness/",
    hosts: ["instagram.com"],
  },
  facebook: {
    label: "Линк към Facebook страница",
    placeholder: "https://www.facebook.com/yourbusiness",
    hosts: ["facebook.com", "fb.com", "fb.me"],
  },
};
function validLink(value: string, hosts: string[]) {
  try {
    const u = new URL(value.trim());
    const host = u.hostname.toLowerCase();
    return (
      u.protocol === "https:" &&
      hosts.some(
        (h) =>
          host === h ||
          (h.endsWith(".") ? host.startsWith(h) : host.endsWith("." + h)),
      )
    );
  } catch {
    return false;
  }
}
const ReviewProductPersonalization: React.FC<Props> = ({
  platform,
  productName,
  productImage,
}) => {
  const [business, setBusiness] = React.useState("");
  const [destination, setDestination] = React.useState("");
  const [logo, setLogo] = React.useState<File | null>(null);
  const [logoPreview, setLogoPreview] = React.useState("");
  const [showPreview, setShowPreview] = React.useState(false);
  const [error, setError] = React.useState("");
  const config = fields[platform];
  React.useEffect(() => {
    setBusiness("");
    setDestination("");
    setLogo(null);
    setShowPreview(false);
    setError("");
  }, [platform]);
  React.useEffect(() => {
    if (!logo) {
      setLogoPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(logo);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logo]);
  const preview = () => {
    if (!business.trim()) {
      setError("Въведи име на бизнеса.");
      return;
    }
    if (!validLink(destination, config.hosts)) {
      setError("Въведи валиден HTTPS линк към избраната платформа.");
      return;
    }
    setError("");
    setShowPreview(true);
  };
  return (
    <section
      className="mt-9 overflow-hidden rounded-[28px] border border-[#dfe8dc] bg-white p-6 sm:p-8"
      aria-label="Персонализация на QR стойка"
    >
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.15em] text-[#57975b]">
        <span className="h-2 w-2 rounded-full bg-[#79c57c]" /> Персонализация
      </div>
      <h2 className="mt-3 text-2xl font-black tracking-tight">
        Направи я своя.
      </h2>
      <p className="mt-2 text-sm leading-6 text-neutral-500">
        Въведи данните за твоята QR стойка и прегледай заявката преди поръчка.
      </p>
      <div className="mt-7 space-y-5">
        <label className="block">
          <span className="text-sm font-bold">
            Име на бизнеса <span className="text-red-500">*</span>
          </span>
          <input
            value={business}
            maxLength={90}
            onChange={(e) => {
              setBusiness(e.target.value);
              setError("");
            }}
            placeholder="Напр. Bistro Verde"
            className="mt-2 h-12 w-full rounded-xl border border-[#dce5d8] bg-[#fafcf9] px-4 text-sm outline-none focus:border-[#6db675]"
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">
            {config.label} <span className="text-red-500">*</span>
          </span>
          <span className="relative mt-2 block">
            <Link2
              size={17}
              className="absolute left-4 top-4 text-neutral-400"
            />
            <input
              type="url"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setError("");
              }}
              placeholder={config.placeholder}
              className="h-12 w-full rounded-xl border border-[#dce5d8] bg-[#fafcf9] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#6db675]"
            />
          </span>
        </label>
        <div>
          <div className="text-sm font-bold">
            Лого на бизнеса{" "}
            <span className="font-normal text-neutral-500">(по избор)</span>
          </div>
          <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#b9cdb6] bg-[#fafcf9] px-4 py-4 text-sm hover:border-[#6db675]">
            <ImagePlus size={22} className="text-[#57975b]" />
            <span className="flex-1 truncate">
              {logo ? logo.name : "Качи PNG, JPG или WebP (до 5 MB)"}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (
                  !["image/png", "image/jpeg", "image/webp"].includes(
                    file.type,
                  ) ||
                  file.size > 5 * 1024 * 1024
                ) {
                  setError("Избери PNG, JPG или WebP до 5 MB.");
                  e.target.value = "";
                  return;
                }
                setLogo(file);
                setError("");
              }}
            />
          </label>
          {logoPreview && (
            <div className="mt-3 flex items-center gap-3">
              <img
                src={logoPreview}
                alt="Преглед на логото"
                className="h-14 w-14 rounded-xl border object-contain"
              />
              <button
                type="button"
                onClick={() => setLogo(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 hover:text-black"
              >
                <X size={14} /> Премахни
              </button>
            </div>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={preview}
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-[#171c16] px-6 py-4 text-sm font-extrabold text-white transition hover:bg-[#315a36]"
      >
        Прегледай данните <Check size={18} />
      </button>
      <p className="mt-3 text-center text-xs leading-5 text-neutral-500">
        Това е локален преглед. Данните не се изпращат и не се записват.
      </p>
      {showPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Преглед на персонализацията"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPreview(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black">Преглед на продукта</h3>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                aria-label="Затвори"
                className="rounded-full p-2 hover:bg-neutral-100"
              >
                <X />
              </button>
            </div>
            <img
              src={productImage}
              alt={productName}
              className="mt-5 aspect-[16/9] w-full rounded-2xl bg-neutral-100 object-cover"
            />
            <dl className="mt-5 space-y-3 break-words text-sm">
              <div>
                <dt className="font-bold">Продукт</dt>
                <dd>{productName}</dd>
              </div>
              <div>
                <dt className="font-bold">Бизнес</dt>
                <dd>{business.trim()}</dd>
              </div>
              <div>
                <dt className="font-bold">Линк</dt>
                <dd>{destination.trim()}</dd>
              </div>
              <div>
                <dt className="font-bold">Лого</dt>
                <dd>{logo?.name || "Без лого"}</dd>
              </div>
            </dl>
            <div className="mt-6 rounded-xl bg-[#f2f7ef] p-4 text-sm text-[#476447]">
              Това е преглед на въведените данни, не визуализация на готовия
              печатен дизайн.
            </div>
            <button
              type="button"
              disabled
              className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#171c16] p-4 text-sm font-bold text-white opacity-50"
            >
              <ShoppingBag size={17} /> Поръчка — скоро
            </button>
            <p className="mt-2 text-center text-xs text-neutral-500">
              Поръчките ще се активират след свързване с Laravel API.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
export default ReviewProductPersonalization;
