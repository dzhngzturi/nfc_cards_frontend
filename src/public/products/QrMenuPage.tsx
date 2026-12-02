import React, { useEffect, useState } from "react";
import { getPublicSections, type SiteSection } from "../../api/siteContent";
import QrMenuDemoSection from "../../features/qr-menu/components/QrMenuDemoSection";
import QrMenuAdminSection from "../../features/qr-menu/components/QrMenuAdminSection";
import ContactSection from "../../features/home/components/ContactSection";
import {
  ArrowRight,
  Check,
  Globe2,
  LayoutDashboard,
  QrCode,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

const benefits = [
  {
    icon: Zap,
    title: "Промени за секунди",
    text: "Редактирай цени, описания и предложения без нов печат.",
  },
  {
    icon: Globe2,
    title: "На повече езици",
    text: "Посрещай гости от различни държави с удобно многоезично меню.",
  },
  {
    icon: Smartphone,
    title: "Без приложение",
    text: "Гостът сканира QR кода и менюто се отваря в браузъра.",
  },
  {
    icon: LayoutDashboard,
    title: "Пълен контрол",
    text: "Управлявай категории, ястия и снимки от собствен админ панел.",
  },
];

const dishes = [
  {
    name: "Бургер Класик",
    detail: "Телешко месо · чедър · сос",
    price: "12,90 €",
    emoji: "🍔",
    bg: "bg-amber-100",
  },
  {
    name: "Паста Алфредо",
    detail: "Сметанов сос · пармезан",
    price: "10,50 €",
    emoji: "🍝",
    bg: "bg-orange-100",
  },
  {
    name: "Салата Капрезе",
    detail: "Моцарела · домати · босилек",
    price: "8,90 €",
    emoji: "🥗",
    bg: "bg-lime-100",
  },
];

const PhonePreview: React.FC = () => (
  <div className="relative mx-auto w-[min(100%,330px)] rounded-[42px] border-[9px] border-[#202020] bg-white p-2 shadow-[0_35px_85px_rgba(0,0,0,.23)]">
    <div className="absolute left-1/2 top-3 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#202020]" />
    <div className="overflow-hidden rounded-[30px] bg-[#fafaf8]">
      <div className="flex h-44 flex-col justify-end bg-[#243b2c] px-5 pb-5 text-white">
        <span className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#c4ef94]">
          Bistro Verde
        </span>
        <div className="text-2xl font-black leading-none">Нашето меню</div>
        <div className="mt-2 text-[11px] text-white/70">
          Свежи вкусове. Всеки ден.
        </div>
      </div>
      <div className="px-4 pb-5 pt-4">
        <div className="mb-4 flex gap-2 overflow-hidden text-[11px] font-bold whitespace-nowrap">
          <span className="rounded-full bg-[#c5f19a] px-3 py-2 text-[#172218]">
            Всички
          </span>
          <span className="rounded-full bg-white px-3 py-2 text-neutral-600">
            Основни
          </span>
          <span className="rounded-full bg-white px-3 py-2 text-neutral-600">
            Салати
          </span>
        </div>
        <div className="mb-3 text-sm font-extrabold">Популярни предложения</div>
        <div className="space-y-2.5">
          {dishes.map((dish) => (
            <div
              key={dish.name}
              className="flex items-center gap-3 rounded-2xl border border-neutral-100 bg-white p-2.5 shadow-sm"
            >
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-3xl ${dish.bg}`}
                aria-hidden="true"
              >
                {dish.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-extrabold text-[#181818]">
                  {dish.name}
                </div>
                <div className="mt-1 text-[9px] leading-3 text-neutral-500">
                  {dish.detail}
                </div>
                <div className="mt-2 text-xs font-extrabold">{dish.price}</div>
              </div>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c5f19a] text-sm font-bold">
                +
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-center text-[9px] text-neutral-400">
          Примерен интерфейс · NFC Cards
        </div>
      </div>
    </div>
  </div>
);

const textValue = (
  content: Record<string, unknown>,
  key: string,
  fallback: string,
) => (typeof content[key] === "string" ? (content[key] as string) : fallback);

const QrMenuPage: React.FC = () => {
  const [sections, setSections] = useState<SiteSection[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    getPublicSections("qr-menu")
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data) || data.length === 0) {
          setLoadState("error");
          return;
        }
        setSections(data);
        setLoadState("ready");
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  if (loadState === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[65vh] items-center justify-center bg-[#0b0e0c] px-5 text-white"
        style={{ fontFamily: '"Red Hat Text", system-ui, sans-serif' }}
      >
        <div className="flex items-center gap-3 text-sm font-semibold text-white/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-[#35d47b]" />
          Зареждане на QR менюто...
        </div>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div
        role="alert"
        className="flex min-h-[65vh] flex-col items-center justify-center gap-5 bg-[#0b0e0c] px-5 text-center text-white"
        style={{ fontFamily: '"Red Hat Text", system-ui, sans-serif' }}
      >
        <h1 className="text-2xl font-extrabold">
          Съдържанието временно не е достъпно.
        </h1>
        <p className="max-w-md text-sm text-white/65">
          Не успяхме да заредим страницата. Опитай отново.
        </p>
        <button
          type="button"
          onClick={() => {
            setLoadState("loading");
            setRetryCount((count) => count + 1);
          }}
          className="rounded-full bg-[#35d47b] px-6 py-3 text-sm font-bold text-[#07140c]"
        >
          Опитай отново
        </button>
      </div>
    );
  }

  const section = (key: string) => sections.find((item) => item.key === key);
  const content = (key: string): Record<string, unknown> =>
    section(key)?.content ?? {};
  const visible = (key: string) =>
    !section(key) || section(key)?.is_active !== false;
  const txt = (key: string, field: string, fallback: string) =>
    textValue(content(key), field, fallback);
  const benefitsData = Array.isArray(content("qr_menu_benefits").items)
    ? (content("qr_menu_benefits").items as Record<string, unknown>[]).map(
        (item, index) => ({
          icon: benefits[index % benefits.length].icon,
          title: textValue(item, "title", ""),
          text: textValue(item, "text", ""),
        }),
      )
    : benefits;
  return (
    <div
      className="overflow-hidden bg-white text-[#171717]"
      style={{ fontFamily: '"Red Hat Text", system-ui, sans-serif' }}
    >
      {/* Hero — premium product presentation */}
      {visible("qr_menu_hero") && (
        <section
          data-cms-section="qr_menu_hero"
          className="relative isolate overflow-hidden bg-[#0b0e0c] text-white"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_45%,rgba(39,128,72,0.22),transparent_53%)]" />
          <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-20 top-40 h-80 w-80 rounded-full border border-white/10" />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-16 pt-16 sm:px-8 lg:min-h-[740px] lg:grid-cols-[1.05fr_.95fr] lg:gap-14 lg:pb-24 lg:pt-24">
            <div className="relative z-10">
              <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[.06] px-4 py-2 text-[11px] font-bold uppercase tracking-[.17em] text-white/80">
                <span className="h-2 w-2 rounded-full bg-[#37d580] shadow-[0_0_14px_#37d580]" />
                {txt("qr_menu_hero", "eyebrow", "NFC Cards / Дигитално меню")}
              </div>
              <h1 className="max-w-[680px] text-[clamp(3.1rem,6.4vw,6rem)] font-black leading-[1.02] tracking-[-.065em]">
                {txt("qr_menu_hero", "heading_line1", "Менюто ти.")}{" "}
                <span className="text-[#35d47b]">
                  {txt("qr_menu_hero", "heading_line2", "На ново ниво.")}
                </span>
              </h1>
              <p className="mt-7 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
                {txt(
                  "qr_menu_hero",
                  "description",
                  "Превърни обикновеното меню в модерно дигитално преживяване. Гостите сканират QR кода, а ти управляваш категории, снимки, цени и езици от един удобен панел.",
                )}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href={txt("qr_menu_hero", "button_url", "#qr-menu-contact")}
                  className="inline-flex items-center justify-center gap-3 rounded-full bg-[#35d47b] px-8 py-4 text-sm font-extrabold text-[#07140c] transition hover:bg-[#6dea9e]"
                >
                  {txt("qr_menu_hero", "button_text", "Поискай оферта")}{" "}
                  <ArrowRight size={18} />
                </a>
                <a
                  href={txt(
                    "qr_menu_hero",
                    "secondary_button_url",
                    "#menu-benefits",
                  )}
                  className="inline-flex items-center justify-center gap-3 rounded-full border border-white/25 px-8 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  {txt(
                    "qr_menu_hero",
                    "secondary_button_text",
                    "Разгледай предимствата",
                  )}{" "}
                  <ArrowRight size={17} />
                </a>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-white/70">
                {(Array.isArray(content("qr_menu_hero").badges)
                  ? (content("qr_menu_hero").badges as string[])
                  : ["Без приложение", "Лесна редакция", "Многоезично меню"]
                ).map((item) => (
                  <span key={item} className="flex items-center gap-2">
                    <Check size={16} className="text-[#35d47b]" /> {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative flex min-h-[540px] items-center justify-center py-5 sm:min-h-[620px]">
              <div className="pointer-events-none absolute h-[390px] w-[390px] max-w-full rounded-full bg-[#2d9b58]/20 blur-[85px]" />
              <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full border border-white/10 sm:h-64 sm:w-64" />
              <div className="relative z-10 w-full max-w-[350px] rotate-[-4deg] transition-transform duration-500 hover:rotate-0">
                <PhonePreview />
              </div>
              <div className="absolute right-0 top-12 z-20 hidden rotate-6 rounded-2xl border border-white/15 bg-[#1a241e]/95 px-5 py-4 shadow-2xl sm:block">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  <QrCode size={19} className="text-[#35d47b]" /> Сканирай и
                  разгледай
                </div>
                <div className="mt-1 text-xs text-white/55">
                  Директно през телефона
                </div>
              </div>
              <div className="absolute bottom-12 left-0 z-20 hidden -rotate-6 rounded-2xl bg-[#35d47b] px-5 py-4 text-[#07140c] shadow-2xl sm:block">
                <div className="text-sm font-extrabold">Винаги актуално</div>
                <div className="mt-1 text-xs">Променяш цени по всяко време</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {visible("qr_menu_demo") && (
        <div data-cms-section="qr_menu_demo">
          <QrMenuDemoSection content={content("qr_menu_demo")} />
        </div>
      )}

      {visible("qr_menu_benefits") && (
        <section
          data-cms-section="qr_menu_benefits"
          id="menu-benefits"
          className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#639b43]">
              {txt("qr_menu_benefits", "eyebrow", "ПРЕДИМСТВА")}
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              {txt(
                "qr_menu_benefits",
                "heading",
                "По-добро преживяване за гостите. По-лесна работа за теб.",
              )}
            </h2>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefitsData.map(({ icon: Icon, title, text }, index) => (
              <div
                key={`${index}-${title}`}
                className="rounded-3xl border border-neutral-200 bg-white p-7 transition hover:border-[#a9d28f] hover:shadow-lg"
              >
                <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf5e2] text-[#4f8a32]">
                  <Icon size={24} />
                </div>
                <h3 className="text-lg font-extrabold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {visible("qr_menu_admin") && (
        <div data-cms-section="qr_menu_admin">
          <QrMenuAdminSection content={content("qr_menu_admin")} />
        </div>
      )}

      {visible("qr_menu_steps") && (
        <section
          data-cms-section="qr_menu_steps"
          className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28"
        >
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#639b43]">
              {txt("qr_menu_steps", "eyebrow", "КАК РАБОТИ")}
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              {txt("qr_menu_steps", "heading", "Три лесни стъпки")}
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {(Array.isArray(content("qr_menu_steps").items)
              ? (
                  content("qr_menu_steps").items as Record<string, unknown>[]
                ).map((item, index) => ({
                  n: textValue(item, "n", String(index + 1).padStart(2, "0")),
                  icon: [UtensilsCrossed, QrCode, Sparkles][index % 3],
                  t: textValue(item, "t", ""),
                  d: textValue(item, "d", ""),
                }))
              : [
                  {
                    n: "01",
                    icon: UtensilsCrossed,
                    t: "Създаваме менюто",
                    d: "Подреждаме категориите, продуктите и визията за твоя ресторант.",
                  },
                  {
                    n: "02",
                    icon: QrCode,
                    t: "Поставяш QR кода",
                    d: "Гостите сканират от масата и разглеждат менюто директно.",
                  },
                  {
                    n: "03",
                    icon: Sparkles,
                    t: "Управляваш свободно",
                    d: "Актуализираш съдържанието през панела, когато пожелаеш.",
                  },
                ]
            ).map(({ n, icon: Icon, t, d }) => (
              <div key={n} className="rounded-3xl bg-[#f5f7f2] p-8">
                <div className="flex items-center justify-between">
                  <Icon size={27} className="text-[#548c39]" />
                  <span className="text-5xl font-black text-[#dce8d4]">
                    {n}
                  </span>
                </div>
                <h3 className="mt-10 text-xl font-extrabold">{t}</h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">{d}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {visible("qr_menu_cta") && (
        <section
          data-cms-section="qr_menu_cta"
          className="bg-[#101813] px-5 py-20 text-white sm:px-8 lg:py-28"
        >
          <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[1.3fr_.7fr]">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#9ee8b1]">
                ТВОЕТО МЕНЮ, ТВОЯТ КОНТРОЛ
              </p>
              <h2 className="mt-5 max-w-3xl text-4xl font-black leading-[1.1] tracking-[-.04em] sm:text-6xl">
                {txt("qr_menu_cta", "heading_line1", "По-малко печат.")}{" "}
                <span className="text-[#9ee8b1]">
                  {txt("qr_menu_cta", "heading_line2", "Повече възможности.")}
                </span>
              </h2>
              <p className="mt-6 max-w-xl text-base leading-8 text-white/65">
                {txt(
                  "qr_menu_cta",
                  "description",
                  "Представи ястията си по модерен начин, актуализирай менюто самостоятелно и предложи удобно преживяване на всеки гост.",
                )}
              </p>
              <a
                href={txt("qr_menu_cta", "button_url", "#qr-menu-contact")}
                className="mt-9 inline-flex items-center justify-center gap-3 rounded-full bg-[#9ee8b1] px-8 py-4 text-sm font-extrabold text-[#101813] transition hover:bg-white"
              >
                {txt(
                  "qr_menu_cta",
                  "button_text",
                  "Поискай индивидуална оферта",
                )}{" "}
                <ArrowRight size={18} />
              </a>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {(Array.isArray(content("qr_menu_cta").items)
                ? (
                    content("qr_menu_cta").items as Record<string, unknown>[]
                  ).map((item, index) => [
                    textValue(item, "n", String(index + 1).padStart(2, "0")),
                    textValue(item, "title", ""),
                    textValue(item, "text", ""),
                  ])
                : [
                    ["01", "Сканиране", "QR кодът отваря менюто в браузъра."],
                    [
                      "02",
                      "Управление",
                      "Редактираш продукти и цени през панела.",
                    ],
                    [
                      "03",
                      "Представяне",
                      "Снимки, описания, алергени и езици.",
                    ],
                  ]
              ).map(([number, title, description]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/15 bg-white/[.05] p-5"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-[#9ee8b1]">
                      {number}
                    </span>
                    <h3 className="text-lg font-extrabold">{title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-white/60">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {visible("qr_menu_contact") && (
        <div
          data-cms-section="qr_menu_contact"
          id="qr-menu-contact"
          className="scroll-mt-24"
        >
          <ContactSection />
        </div>
      )}
    </div>
  );
};

export default QrMenuPage;
