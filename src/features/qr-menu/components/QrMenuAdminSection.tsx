import { resolveAssetUrl } from "@/utils/assetUrl";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Expand, X } from "lucide-react";

type Screen = {
  id: string;
  title: string;
  image: string;
  description: string;
  points: string[];
};
type Props = { content?: Record<string, unknown> };
const defaults: Screen[] = [
  {
    id: "categories",
    title: "Категории",
    image: "/admin-screenshots/categories.webp",
    description:
      "Добавяй категории, качвай снимки и подреждай менюто според нуждите на заведението.",
    points: [
      "Създаване и редактиране",
      "Снимки и активност",
      "Подреждане на категориите",
    ],
  },
  {
    id: "add-dish",
    title: "Добавяне на ястие",
    image: "/admin-screenshots/add-dish.webp",
    description:
      "Въвеждай нови ястия с цена, категория, снимка, порция и информация за алергени.",
    points: ["Цена и категория", "Снимка и описание", "Алергени и варианти"],
  },
  {
    id: "dishes",
    title: "Всички ястия",
    image: "/admin-screenshots/dishes.webp",
    description:
      "Откривай и управлявай продуктите с търсене, филтри и бърз достъп до редактиране.",
    points: ["Търсене и филтри", "Цени и снимки", "Редактиране и подреждане"],
  },
  {
    id: "edit-dish",
    title: "Редактиране",
    image: "/admin-screenshots/edit-dish.webp",
    description:
      "Променяй информацията за всяко ястие по всяко време, без да печаташ ново меню.",
    points: [
      "Актуализиране на цени",
      "Порции и варианти",
      "Редакция на описание",
    ],
  },
  {
    id: "promo-banner",
    title: "Промо банер",
    image: "/admin-screenshots/promo-banner.webp",
    description:
      "Представяй специални предложения с банер и избирай кога да се показва промоцията.",
    points: [
      "Начална и крайна дата",
      "Заглавие и изображение",
      "Бутон към избрано ястие",
    ],
  },
];
const value = (
  content: Record<string, unknown>,
  key: string,
  fallback: string,
) => (typeof content[key] === "string" ? (content[key] as string) : fallback);
const readScreens = (content: Record<string, unknown>): Screen[] => {
  if (!Array.isArray(content.screens)) return defaults;
  return content.screens
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === "object" && !Array.isArray(item),
    )
    .map((item, index) => ({
      id: typeof item.id === "string" && item.id ? item.id : `screen-${index}`,
      title: typeof item.title === "string" ? item.title : "",
      image: typeof item.image === "string" ? item.image : "",
      description: typeof item.description === "string" ? item.description : "",
      points: Array.isArray(item.points)
        ? item.points.filter((p): p is string => typeof p === "string")
        : [],
    }));
};
export default function QrMenuAdminSection({ content = {} }: Props) {
  const screens = readScreens(content);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const index = screens.length ? Math.min(active, screens.length - 1) : 0;
  const screen = screens[index];
  const screenCount = screens.length;

  const change = useCallback(
    (delta: number) => {
      setActive((current) =>
        screenCount
          ? (Math.min(current, screenCount - 1) + delta + screenCount) %
            screenCount
          : 0,
      );
    },
    [screenCount],
  );

  useEffect(() => {
    if (!zoomed) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
      if (event.key === "ArrowRight") change(1);
      if (event.key === "ArrowLeft") change(-1);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomed, change]);

  return (
    <section
      className="bg-[#111713] py-20 text-white lg:py-28"
      aria-labelledby="qr-admin-title"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#9ae6aa]">
            {value(content, "eyebrow", "РЕАЛЕН АДМИНИСТРАТИВЕН ПАНЕЛ")}
          </p>
          <h2
            id="qr-admin-title"
            className="mt-5 text-4xl font-black leading-[1.1] tracking-tight sm:text-5xl"
          >
            {value(content, "heading_line1", "Управлявай менюто")}{" "}
            <span className="text-[#8fe0a4]">
              {value(content, "heading_line2", "самостоятелно.")}
            </span>
          </h2>
          <p className="mt-5 text-base leading-8 text-white/65">
            {value(
              content,
              "description",
              "Разгледай истински екрани от системата — от добавяне на ястия до управление на промоции.",
            )}
          </p>
        </div>
        {screen ? (
          <>
            <div
              className="mt-9 flex gap-2 overflow-x-auto pb-3"
              role="tablist"
              aria-label="Функции на административния панел"
            >
              {screens.map((item, i) => (
                <button
                  key={`${item.id}-${i}`}
                  type="button"
                  role="tab"
                  id={`admin-tab-${i}`}
                  aria-selected={i === index}
                  aria-controls="admin-screen-panel"
                  onClick={() => setActive(i)}
                  className={`shrink-0 rounded-full border px-5 py-3 text-sm font-bold transition ${i === index ? "border-[#9de7a9] bg-[#9de7a9] text-[#122017]" : "border-white/20 bg-white/5 text-white/80 hover:border-white/50"}`}
                >
                  {item.title}
                </button>
              ))}
            </div>
            <div
              className="mt-5 overflow-hidden rounded-[25px] border border-white/15 bg-[#202923] shadow-[0_30px_80px_rgba(0,0,0,.25)]"
              id="admin-screen-panel"
              role="tabpanel"
              aria-labelledby={`admin-tab-${index}`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff7777]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f6c55f]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#8bdc9a]" />
                  <span className="ml-3 text-xs text-white/50">
                    {value(content, "panel_label", "QR Menu / Админ панел")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomed(true)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-white/85 hover:bg-white/10"
                  aria-label="Увеличи снимката"
                >
                  <Expand size={15} />{" "}
                  <span className="hidden sm:inline">Увеличи</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(true)}
                className="block w-full cursor-zoom-in bg-white"
                aria-label={`Увеличи екран: ${screen.title}`}
              >
                <img
                  src={resolveAssetUrl(screen.image)}
                  alt={`Реална снимка от административния панел: ${screen.title}`}
                  className="block h-auto w-full"
                  loading="lazy"
                />
              </button>
            </div>
            <div className="mt-7 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h3 className="text-2xl font-extrabold">{screen.title}</h3>
                <p className="mt-2 text-sm leading-7 text-white/65">
                  {screen.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {screen.points.map((point, i) => (
                    <span
                      key={`${point}-${i}`}
                      className="inline-flex items-center gap-2 text-xs text-white/75"
                    >
                      <Check size={15} className="text-[#8fe0a4]" />
                      {point}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="mr-2 text-sm tabular-nums text-white/50">
                  {index + 1} / {screens.length}
                </span>
                <button
                  type="button"
                  onClick={() => change(-1)}
                  aria-label="Предишна снимка"
                  className="rounded-full border border-white/25 p-3 hover:bg-white/10"
                >
                  <ArrowLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => change(1)}
                  aria-label="Следваща снимка"
                  className="rounded-full bg-[#9de7a9] p-3 text-[#122017] hover:bg-[#b6f0bd]"
                >
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-9 text-sm text-white/60">Няма добавени екрани.</p>
        )}
      </div>
      {zoomed && screen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Увеличен екран: ${screen.title}`}
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 p-3 sm:p-6"
        >
          <div className="mb-3 flex items-center justify-between gap-3 text-white">
            <strong className="text-sm sm:text-base">{screen.title}</strong>
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="rounded-full bg-white/15 p-3"
              aria-label="Затвори"
            >
              <X size={20} />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
            <img
              src={resolveAssetUrl(screen.image)}
              alt={`Увеличен екран: ${screen.title}`}
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div className="mt-3 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => change(-1)}
              className="rounded-full bg-white/15 p-3"
              aria-label="Предишна снимка"
            >
              <ArrowLeft size={20} />
            </button>
            <span className="text-sm text-white/70">
              {index + 1} / {screens.length}
            </span>
            <button
              type="button"
              onClick={() => change(1)}
              className="rounded-full bg-white/15 p-3"
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
