import { resolveAssetUrl } from "@/utils/assetUrl";
import React, { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Globe2,
  QrCode,
  Search,
  Smartphone,
} from "lucide-react";

type Content = Record<string, unknown>;
type DemoDish = {
  name: string;
  description: string;
  price: string;
  emoji: string;
  category: string;
  image?: string;
};
const defaultDishes: DemoDish[] = [
  {
    name: "Бургер Класик",
    description: "Телешко месо · чедър · домашен сос",
    price: "12,90 €",
    emoji: "🍔",
    category: "Основни",
  },
  {
    name: "Паста Алфредо",
    description: "Сметанов сос · пармезан",
    price: "10,50 €",
    emoji: "🍝",
    category: "Основни",
  },
  {
    name: "Салата Капрезе",
    description: "Моцарела · домати · босилек",
    price: "8,90 €",
    emoji: "🥗",
    category: "Салати",
  },
  {
    name: "Шоколадов мус",
    description: "Черен шоколад · свежи плодове",
    price: "6,50 €",
    emoji: "🍫",
    category: "Десерти",
  },
];
const defaultFeatures = [
  {
    title: "Едно сканиране",
    text: "Гостите отварят менюто директно от QR кода на масата.",
  },
  {
    title: "Бързо откриване",
    text: "Категории и търсене улесняват избора на ястие.",
  },
  {
    title: "Гъвкаво съдържание",
    text: "Езици, снимки и цени се настройват от административния панел.",
  },
];
const featureIcons = [QrCode, Search, Globe2];
const str = (v: unknown, fallback = "") =>
  typeof v === "string" ? v : fallback;
const records = (v: unknown): Record<string, unknown>[] | null =>
  Array.isArray(v)
    ? v.filter(
        (x): x is Record<string, unknown> =>
          !!x && typeof x === "object" && !Array.isArray(x),
      )
    : null;

const QrMenuDemoSection: React.FC<{ content?: Content }> = ({
  content = {},
}) => {
  const [category, setCategory] = useState("Всички");
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState<"BG" | "EN">("BG");
  const txt = (key: string, fallback: string) => str(content[key], fallback);
  const dishes = (records(content.dishes) ?? defaultDishes).map((dish) => ({
    name: str(dish.name),
    description: str(dish.description),
    price: str(dish.price),
    emoji: str(dish.emoji, "🍽️"),
    category: str(dish.category),
    image: str(dish.image),
  }));
  const features = (records(content.features) ?? defaultFeatures).map(
    (item) => ({ title: str(item.title), text: str(item.text) }),
  );
  const categories = [
    "Всички",
    ...Array.from(new Set(dishes.map((dish) => dish.category).filter(Boolean))),
  ];
  const selectedCategory = categories.includes(category) ? category : "Всички";
  const filtered = dishes.filter(
    (dish) =>
      (selectedCategory === "Всички" || dish.category === selectedCategory) &&
      `${dish.name} ${dish.description}`
        .toLocaleLowerCase("bg")
        .includes(search.toLocaleLowerCase("bg")),
  );

  return (
    <section
      id="menu-demo"
      aria-labelledby="menu-demo-title"
      className="relative overflow-hidden bg-[#f4f6f2] py-20 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#44894e]">
              {txt("eyebrow", "ИНТЕРАКТИВНА ДЕМОНСТРАЦИЯ")}
            </p>
            <h2
              id="menu-demo-title"
              className="mt-4 max-w-2xl text-4xl font-black leading-[1.1] tracking-[-.045em] text-[#101712] sm:text-5xl lg:text-6xl"
            >
              {txt("heading_line1", "Виж как изглежда")}{" "}
              <span className="text-[#328e51]">
                {txt("heading_line2", "менюто за гостите.")}
              </span>
            </h2>
          </div>
          <p className="max-w-lg text-base leading-8 text-neutral-600">
            {txt(
              "description",
              "Избери категория или потърси ястие в примерното меню. Това е демонстрационен интерфейс — реалното меню се настройва според твоя ресторант.",
            )}
          </p>
        </div>
        <div className="mt-12 grid gap-8 lg:grid-cols-[.7fr_1.3fr] lg:items-center lg:gap-12">
          <div className="space-y-5">
            {features.map(({ title, text }, index) => {
              const Icon = featureIcons[index % featureIcons.length];
              return (
                <div
                  key={index}
                  className="flex gap-4 rounded-2xl border border-[#e0e8dd] bg-white/80 p-5 sm:p-6"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e3f3e6] text-[#288448]">
                    <Icon size={23} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#162018]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                      {text}
                    </p>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center gap-2 px-2 text-xs font-semibold text-[#39844c]">
              <Check size={16} />{" "}
              {txt("hint", "Пробвай категориите и търсенето вдясно")}{" "}
              <ArrowUpRight size={15} />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[640px]">
            <div className="pointer-events-none absolute -inset-5 rounded-[40px] bg-[#65bf7c]/15 blur-3xl" />
            <div className="relative overflow-hidden rounded-[30px] border border-[#d9e4d8] bg-white shadow-[0_35px_90px_rgba(18,47,26,.14)]">
              <div className="flex items-center justify-between border-b border-neutral-100 bg-[#111a13] px-5 py-4 text-white sm:px-7">
                <div className="flex items-center gap-2 text-xs font-bold tracking-widest">
                  <Smartphone size={16} className="text-[#6fdf91]" />{" "}
                  {txt("demo_label", "ПРИМЕРНО QR МЕНЮ")}
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold text-white/70">
                  DEMO
                </span>
              </div>
              <div className="bg-[#1d3928] px-5 pb-7 pt-9 text-white sm:px-8">
                <p className="text-[11px] font-bold uppercase tracking-[.22em] text-[#a9eab9]">
                  {txt("restaurant_name", "BISTRO VERDE")}
                </p>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-3xl font-black tracking-tight sm:text-4xl">
                      {txt("menu_title", "Нашето меню")}
                    </h3>
                    <p className="mt-2 text-sm text-white/65">
                      {txt("menu_subtitle", "Свежи вкусове. Всеки ден.")}
                    </p>
                  </div>
                  <div
                    className="flex shrink-0 gap-1 rounded-full border border-white/20 p-1"
                    aria-label="Език на демонстрацията"
                  >
                    {(["BG", "EN"] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        aria-pressed={language === lang}
                        className={`rounded-full px-2.5 py-1.5 text-[10px] font-bold transition ${language === lang ? "bg-[#79e399] text-[#102018]" : "text-white/70 hover:text-white"}`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-7">
                <label className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-[#f8faf7] px-4 py-3 text-neutral-400 focus-within:border-[#56ad70]">
                  <Search size={18} aria-hidden="true" />
                  <span className="sr-only">Търси ястие</span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      language === "BG"
                        ? "Потърси ястие..."
                        : "Search dishes..."
                    }
                    className="w-full min-w-0 bg-transparent text-sm text-[#18251a] outline-none placeholder:text-neutral-400"
                  />
                </label>
                <div
                  className="mt-5 flex gap-2 overflow-x-auto pb-2"
                  aria-label="Категории"
                >
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={selectedCategory === item}
                      className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition ${selectedCategory === item ? "bg-[#1d3928] text-white" : "bg-[#eef3ed] text-[#3c5140] hover:bg-[#dce9dc]"}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <h4 className="text-base font-black text-[#152017]">
                    {language === "BG" ? "Нашите предложения" : "Our selection"}
                  </h4>
                  <span className="text-xs text-neutral-500">
                    {filtered.length} {language === "BG" ? "продукта" : "items"}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {filtered.map((dish, index) => (
                    <div
                      key={`${dish.name}-${index}`}
                      className="flex items-center gap-3 rounded-2xl border border-[#edf0eb] bg-white p-3 shadow-sm"
                    >
                      <div
                        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#eff5ea] text-3xl"
                        aria-hidden="true"
                      >
                        {dish.image ? (
                          <img
                            src={resolveAssetUrl(dish.image)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          dish.emoji
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#172218]">
                          {dish.name}
                        </div>
                        <p className="mt-1 text-[10px] leading-4 text-neutral-500">
                          {dish.description}
                        </p>
                        <div className="mt-2 text-xs font-black text-[#2e7944]">
                          {dish.price}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {filtered.length === 0 && (
                  <p className="rounded-xl bg-[#f6f8f4] p-8 text-center text-sm text-neutral-500">
                    Няма намерени ястия.
                  </p>
                )}
                <p className="mt-6 text-center text-[11px] text-neutral-400">
                  {txt(
                    "footer_note",
                    "Демонстрация с примерни продукти и цени",
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
export default QrMenuDemoSection;
