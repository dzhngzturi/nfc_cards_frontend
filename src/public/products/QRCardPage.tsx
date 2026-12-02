import React, { useEffect, useState } from "react";

import { fetchProducts, type Product } from "../../api/products";

import api from "../../api/client";

import { getPublicSections, type SiteSection } from "../../api/siteContent";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CreditCard,
  Globe2,
  Leaf,
  Link2,
  MousePointer2,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Wifi,

    title: "Споделяне с едно докосване",

    text: "Доближаваш NFC картата до съвместим телефон и контактите ти са на екрана.",
  },

  {
    icon: QrCode,

    title: "QR код за всеки телефон",

    text: "Сканиране с камерата — без инсталиране на допълнително приложение.",
  },

  {
    icon: Globe2,

    title: "Всичко на едно място",

    text: "Телефон, имейл, уебсайт и социални профили в една дигитална визитка.",
  },

  {
    icon: Leaf,

    title: "Без повторен печат",

    text: "Променяш информацията в дигиталния профил, без да подменяш физическата карта.",
  },
];

const exampleProducts = [
  {
    title: "За консултанти",

    subtitle: "Професионално първо впечатление",

    image: "/digital-card/consultants.jpg",
  },

  {
    title: "За ресторанти",

    subtitle: "Контакти и социални профили",

    image: "/digital-card/restaurants.webp",
  },

  {
    title: "За салони",

    subtitle: "Споделяй профила си за секунди",

    image: "/digital-card/salons.jpg",
  },
];

const faqs = [
  {
    q: "Трябва ли приложение?",

    a: "Не. NFC работи на съвместими устройства, а QR кодът може да се сканира с камерата на телефона.",
  },

  {
    q: "Мога ли да променям контактите си?",

    a: "Да, дигиталният профил може да бъде актуализиран. Точните възможности зависят от избрания план и настройките на услугата.",
  },

  {
    q: "Какво става, ако телефонът няма NFC?",

    a: "Визитката може да бъде отворена чрез QR код или споделен линк.",
  },
];

type CmsContent = Record<string, unknown>;

const cmsText = (content: CmsContent, key: string, fallback: string) =>
  typeof content[key] === "string" ? (content[key] as string) : fallback;

const cmsArray = <T,>(content: CmsContent, key: string, fallback: T[]): T[] =>
  Array.isArray(content[key]) ? (content[key] as T[]) : fallback;

const cmsImage = (content: CmsContent, key: string, fallback: string) =>
  cmsText(content, key, fallback);

const QrCardPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [catalog, setCatalog] = useState<Product[]>([]);

  const [catalogLoading, setCatalogLoading] = useState(true);

  const [catalogError, setCatalogError] = useState(false);

  const [cms, setCms] = useState<SiteSection[] | null>(null);
  const [cmsLoading, setCmsLoading] = useState(true);
  const [cmsError, setCmsError] = useState(false);

  useEffect(() => {
    let active = true;
    getPublicSections("qr-digitalcard")
      .then((sections) => {
        if (active) setCms(sections);
      })
      .catch(() => {
        if (active) setCmsError(true);
      })
      .finally(() => {
        if (active) setCmsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const section = (key: string): CmsContent =>
    cms?.find((entry) => entry.key === key)?.content ?? {};

  const visible = (key: string) =>
    cmsError || !cms?.length ? true : cms.some((entry) => entry.key === key);

  const hero = section("qr_card_hero");

  const strip = section("qr_card_strip");

  const benefits = section("qr_card_benefits");

  const steps = section("qr_card_steps");

  const examples = section("qr_card_examples");

  const productsContent = section("qr_card_catalog");

  const profile = section("qr_card_profile");

  const faqContent = section("qr_card_faq");

  const cta = section("qr_card_cta");

  useEffect(() => {
    let active = true;

    fetchProducts()
      .then((items) => {
        if (active) setCatalog(Array.isArray(items) ? items : []);
      })

      .catch(() => {
        if (active) setCatalogError(true);
      })

      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const assetUrl = (path?: string | null) => {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    const base = (
      api.defaults.baseURL ||
      import.meta.env.VITE_API_BASE_URL ||
      import.meta.env.VITE_API_URL ||
      ""
    )
      .replace(/\/api\/?$/, "")
      .replace(/\/$/, "");
    return base ? `${base}/${path.replace(/^\//, "")}` : path;
  };

  if (cmsLoading) {
    return (
      <main
        className="flex min-h-[70vh] items-center justify-center bg-[#f8faf6]"
        aria-busy="true"
      >
        <div
          className="h-9 w-9 animate-spin rounded-full border-4 border-[#dce9dd] border-t-[#4a9c62]"
          aria-label="Зареждане"
        />
      </main>
    );
  }

  return (
    <main
      className="overflow-hidden bg-[#f8faf6] text-[#111713]"
      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
    >
      {visible("qr_card_hero") && (
        <section
          data-cms-section="qr_card_hero"
          className="relative isolate overflow-hidden bg-[#f8faf6]"
        >
          <div className="pointer-events-none absolute -right-32 top-4 h-[540px] w-[540px] rounded-full bg-[#dff1df] blur-3xl opacity-70" />

          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-20 md:px-10 lg:min-h-[700px] lg:grid-cols-[1.05fr_.95fr] lg:pb-28 lg:pt-24">
            <div className="relative z-10">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d8e6d7] bg-white px-4 py-2 text-xs font-bold uppercase tracking-[.16em] text-[#326d42]">
                <Sparkles size={14} />{" "}
                {cmsText(hero, "eyebrow", "Нов начин да се представиш")}
              </div>

              <h1 className="max-w-[700px] text-[clamp(3.2rem,6.1vw,6.4rem)] font-black leading-[.99] tracking-[-.065em]">
                {cmsText(hero, "heading_line1", "Една карта.")}

                <br />

                <span className="text-[#63ad74]">
                  {cmsText(hero, "heading_accent", "Безброй")}
                </span>

                <br />

                {cmsText(hero, "heading_line3", "възможности.")}
              </h1>

              <p className="mt-8 max-w-xl text-base leading-8 text-[#59655d] md:text-lg">
                {cmsText(
                  hero,

                  "description",

                  "Споделяй контакти, социални мрежи и уебсайт само с едно докосване или QR код. Модерната визитка, която работи за теб.",
                )}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href={cmsText(hero, "button_url", "#card-products")}
                  className="inline-flex items-center gap-3 rounded-full bg-[#101813] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#2c5035]"
                >
                  {cmsText(hero, "button_text", "Разгледай визитките")}{" "}
                  <ArrowUpRight size={18} />
                </a>

                <a
                  href={cmsText(hero, "secondary_button_url", "#how-it-works")}
                  className="inline-flex items-center gap-2 rounded-full border border-[#cbd8cc] bg-white px-7 py-4 text-sm font-bold transition hover:border-[#7fb68b]"
                >
                  {cmsText(hero, "secondary_button_text", "Как работи")}{" "}
                  <ArrowRight size={17} />
                </a>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-[#526257]">
                <span className="inline-flex items-center gap-2">
                  <Check size={17} className="text-[#4a9c62]" /> NFC + QR
                </span>

                <span className="inline-flex items-center gap-2">
                  <Check size={17} className="text-[#4a9c62]" /> Без приложение
                </span>

                <span className="inline-flex items-center gap-2">
                  <Check size={17} className="text-[#4a9c62]" /> Лесно споделяне
                </span>
              </div>
            </div>

            <div className="relative mx-auto flex w-full max-w-[570px] items-center justify-center py-10">
              <div className="absolute inset-8 rounded-full bg-[#d6ecd7] blur-[70px]" />

              <div className="relative w-[59%] rotate-[-9deg] overflow-hidden rounded-[2.3rem] border-[8px] border-[#18221c] bg-white shadow-[0_35px_80px_rgba(16,30,19,.22)]">
                <div className="mx-auto mt-3 h-1.5 w-16 rounded-full bg-[#1c2920]" />

                <img
                  src={cmsImage(
                    hero,

                    "image_url",

                    "/digital-card/profile-mobile.png",
                  )}
                  alt="Примерен дигитален профил на телефон"
                  className="mt-2 aspect-[9/17] w-full object-cover object-top"
                />
              </div>

              <div className="absolute bottom-[13%] left-[-1%] w-[70%] rotate-[12deg] overflow-hidden rounded-2xl shadow-[0_30px_55px_rgba(0,0,0,.28)] ring-1 ring-white/20">
                <div className="relative aspect-[1.586] bg-gradient-to-br from-[#1e2823] via-[#080d0b] to-[#293a30] p-6 text-white">
                  <div className="absolute right-5 top-5">
                    <Wifi size={25} className="rotate-90 opacity-80" />
                  </div>

                  <div className="absolute bottom-5 left-6">
                    <div className="text-lg font-black tracking-tight md:text-2xl">
                      {cmsText(hero, "card_name", "YOUR NAME")}
                    </div>

                    <div className="mt-1 text-[10px] tracking-[.22em] text-white/60">
                      {cmsText(hero, "card_subtitle", "DIGITAL BUSINESS CARD")}
                    </div>
                  </div>

                  <div className="absolute bottom-5 right-5">
                    <QrCode size={31} className="opacity-80" />
                  </div>
                </div>
              </div>

              <div className="absolute right-0 top-[12%] rounded-2xl border border-[#dbe8dc] bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e0f4e4] text-[#36844d]">
                    <Zap size={16} />
                  </span>{" "}
                  {cmsText(hero, "badge_text", "Споделено за секунди")}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {visible("qr_card_strip") && (
        <section
          data-cms-section="qr_card_strip"
          className="border-y border-[#e4eae2] bg-white py-7"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-5 px-5 text-sm font-bold text-[#68776c] md:justify-between md:px-10">
            <span className="inline-flex items-center gap-2">
              <Wifi size={20} /> {cmsText(strip, "item1", "NFC технология")}
            </span>

            <span className="inline-flex items-center gap-2">
              <QrCode size={20} /> {cmsText(strip, "item2", "QR споделяне")}
            </span>

            <span className="inline-flex items-center gap-2">
              <Smartphone size={20} />{" "}
              {cmsText(strip, "item3", "Мобилен профил")}
            </span>

            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={20} />{" "}
              {cmsText(strip, "item4", "Ти контролираш данните")}
            </span>
          </div>
        </section>
      )}

      {visible("qr_card_benefits") && (
        <section
          data-cms-section="qr_card_benefits"
          className="mx-auto max-w-7xl px-5 py-24 md:px-10 lg:py-32"
        >
          <div className="mb-12 max-w-2xl">
            <p className="mb-4 text-xs font-black uppercase tracking-[.22em] text-[#4a9a60]">
              {cmsText(benefits, "eyebrow", "Предимства")}
            </p>

            <h2 className="text-4xl font-black tracking-[-.05em] md:text-6xl">
              {cmsText(
                benefits,

                "heading",

                "Първото впечатление има значение.",
              )}
            </h2>

            <p className="mt-5 leading-7 text-[#657168]">
              {cmsText(
                benefits,

                "description",

                "Една визитка, която съчетава физически продукт и дигитално присъствие.",
              )}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {cmsArray<{ icon?: string; title: string; text: string }>(
              benefits,

              "items",

              features.map((f) => ({ title: f.title, text: f.text })),
            ).map(({ title, text }, index) => {
              const Icon = [Wifi, QrCode, Globe2, Leaf][index % 4];

              return (
                <article
                  key={title}
                  className="rounded-[1.7rem] border border-[#e3eae2] bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="mb-9 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f5e8] text-[#347c49]">
                    <Icon size={23} />
                  </div>

                  <h3 className="text-xl font-extrabold tracking-tight">
                    {title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#657168]">
                    {text}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {visible("qr_card_steps") && (
        <section
          data-cms-section="qr_card_steps"
          id="how-it-works"
          className="bg-[#111914] py-24 text-white lg:py-32"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:px-10 lg:grid-cols-2">
            <div>
              <p className="mb-4 text-xs font-black uppercase tracking-[.22em] text-[#8fe3a0]">
                {cmsText(steps, "eyebrow", "Толкова е лесно")}
              </p>

              <h2 className="text-4xl font-black tracking-[-.05em] md:text-6xl">
                {cmsText(steps, "heading_line1", "Запознанство.")}

                <br />

                <span className="text-[#8fe3a0]">
                  {cmsText(steps, "heading_accent", "Едно докосване.")}
                </span>
              </h2>

              <p className="mt-6 max-w-md leading-8 text-white/60">
                {cmsText(
                  steps,

                  "description",

                  "Без хартиени визитки, без преписване на телефонни номера и без излишни стъпки.",
                )}
              </p>

              <div className="mt-12 space-y-8">
                {cmsArray(steps, "items", [
                  {
                    n: "01",

                    t: "Доближи или сканирай",

                    d: "Покажи NFC картата или QR кода на новия си контакт.",
                  },

                  {
                    n: "02",

                    t: "Отвори дигиталния профил",

                    d: "Контактите и линковете ти се показват на телефона.",
                  },

                  {
                    n: "03",

                    t: "Запази и се свържи",

                    d: "Получателят може да запази контактите или да отвори социалните ти профили.",
                  },
                ]).map((s) => (
                  <div
                    key={s.n}
                    className="flex gap-5 border-t border-white/15 pt-6"
                  >
                    <span className="text-lg font-black text-[#8fe3a0]">
                      {s.n}
                    </span>

                    <div>
                      <h3 className="text-lg font-bold">{s.t}</h3>

                      <p className="mt-2 text-sm leading-7 text-white/55">
                        {s.d}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative rounded-[2rem] bg-[#233429] p-7 md:p-12">
              <div className="absolute -right-5 -top-5 rounded-2xl bg-[#9ee7ac] p-4 text-[#18331f]">
                <MousePointer2 size={27} />
              </div>

              <img
                src={cmsImage(
                  steps,

                  "image_url",

                  "/digital-card/hero-card.webp",
                )}
                alt="NFC дигитална визитка"
                className="aspect-square w-full rounded-2xl object-cover"
              />

              <div className="mt-5 flex items-center gap-3 text-sm text-white/70">
                <CreditCard size={18} /> Визуализация на NFC визитка
              </div>
            </div>
          </div>
        </section>
      )}

      {visible("qr_card_examples") && (
        <section
          data-cms-section="qr_card_examples"
          id="card-products"
          className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 md:px-10 lg:py-32"
        >
          <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-4 text-xs font-black uppercase tracking-[.22em] text-[#4a9a60]">
                {cmsText(examples, "eyebrow", "Приложения")}
              </p>

              <h2 className="text-4xl font-black tracking-[-.05em] md:text-6xl">
                {cmsText(examples, "heading_line1", "Твоята карта.")}

                <br />

                {cmsText(examples, "heading_line2", "Твоят стил.")}
              </h2>
            </div>

            <p className="max-w-sm leading-7 text-[#657168]">
              {cmsText(
                examples,

                "description",

                "Примери за използване на дигиталната визитка в различни бизнеси.",
              )}
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {cmsArray(examples, "items", exampleProducts).map((p) => (
              <article
                key={p.title}
                className="group overflow-hidden rounded-[1.8rem] border border-[#e0e8df] bg-white"
              >
                <div className="overflow-hidden bg-[#eef3ed]">
                  <img
                    src={p.image}
                    alt={p.title}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-black">{p.title}</h3>

                  <p className="mt-2 text-sm text-[#6b776e]">{p.subtitle}</p>

                  <div className="mt-6 flex items-center gap-2 text-sm font-bold text-[#427d4e]">
                    <Check size={17} /> Примерно приложение
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 text-sm text-[#718075]">
            {cmsText(
              examples,

              "note",

              "Снимките са примерни. Реалният продуктов каталог е показан по-долу.",
            )}
          </p>
        </section>
      )}

      {visible("qr_card_catalog") && (
        <section
          data-cms-section="qr_card_catalog"
          id="real-card-products"
          className="bg-white py-20 md:py-28"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <p className="mb-3 text-xs font-black uppercase tracking-[.22em] text-[#4a9a60]">
              {cmsText(productsContent, "eyebrow", "Продуктов каталог")}
            </p>

            <h2 className="text-4xl font-black tracking-[-.05em] md:text-6xl">
              {cmsText(productsContent, "heading", "Избери своята визитка")}
            </h2>

            <p className="mt-4 max-w-2xl text-[#657168]">
              {cmsText(
                productsContent,

                "description",

                "Всички налични продукти и варианти от каталога.",
              )}
            </p>

            {catalogLoading ? (
              <p className="mt-10 text-[#657168]">Зареждане на продуктите…</p>
            ) : catalogError ? (
              <p className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800">
                Неуспешно зареждане от API. Провери връзката с Laravel.
              </p>
            ) : catalog.length === 0 ? (
              <p className="mt-10 rounded-2xl border border-[#e0e8df] bg-[#f8faf6] p-5 text-[#657168]">
                Все още няма добавени продукти в каталога.
              </p>
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {catalog.flatMap((product) =>
                  (product.variants || []).map((variant) => (
                    <article
                      key={`${product.id}-${variant.id}`}
                      className="overflow-hidden rounded-[1.8rem] border border-[#e0e8df] bg-white shadow-sm"
                    >
                      <div className="aspect-[85.6/54] overflow-hidden bg-[#eef3ed]">
                        {variant.images?.front ? (
                          <img
                            src={assetUrl(variant.images.front)}
                            alt={`${product.name} ${variant.name}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[#718075]">
                            Няма снимка
                          </div>
                        )}
                      </div>

                      <div className="p-6">
                        <h3 className="text-xl font-black">{product.name}</h3>

                        <p className="mt-1 text-sm text-[#657168]">
                          {variant.name}
                        </p>

                        {product.description && (
                          <p className="mt-3 line-clamp-3 text-sm text-[#657168]">
                            {product.description}
                          </p>
                        )}

                        <div className="mt-5 text-2xl font-black">
                          {(variant.price_cents / 100).toFixed(2)} €
                        </div>

                        <Link
                          to={`/product/${product.slug}`}
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111713] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303a32]"
                        >
                          Виж и персонализирай <ArrowRight size={17} />
                        </Link>
                      </div>
                    </article>
                  )),
                )}

                {catalog.every((p) => !p.variants?.length) && (
                  <p className="text-[#657168]">
                    Продуктите нямат добавени варианти.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {visible("qr_card_profile") && (
        <section data-cms-section="qr_card_profile" className="bg-white py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-10 lg:grid-cols-2">
            <div>
              <p className="mb-4 text-xs font-black uppercase tracking-[.22em] text-[#4a9a60]">
                {cmsText(profile, "eyebrow", "Дигитален профил")}
              </p>

              <h2 className="text-4xl font-black tracking-[-.05em] md:text-6xl">
                {cmsText(profile, "heading_line1", "Контактите ти.")}

                <br />

                {cmsText(profile, "heading_line2", "Винаги под ръка.")}
              </h2>

              <p className="mt-6 max-w-lg leading-8 text-[#657168]">
                {cmsText(
                  profile,

                  "description",

                  "Една удобна страница, на която хората могат да намерят начина да се свържат с теб. Без да търсят визитката ти в чекмеджето.",
                )}
              </p>

              <a
                href={cmsText(profile, "button_url", "#card-products")}
                className="mt-8 inline-flex items-center gap-2 font-bold text-[#367a49]"
              >
                {cmsText(profile, "button_text", "Виж приложенията")}{" "}
                <ArrowRight size={18} />
              </a>
            </div>

            <div className="flex justify-center rounded-[2rem] bg-[#eff5ed] p-8">
              <img
                src={cmsImage(
                  profile,

                  "image_url",

                  "/digital-card/profile-mobile.png",
                )}
                alt="Примерен екран на дигитален профил"
                className="max-h-[500px] w-auto rounded-2xl object-contain shadow-2xl"
              />
            </div>
          </div>
        </section>
      )}

      {visible("qr_card_faq") && (
        <section
          data-cms-section="qr_card_faq"
          className="mx-auto max-w-4xl px-5 py-24 md:px-10"
        >
          <p className="mb-4 text-center text-xs font-black uppercase tracking-[.22em] text-[#4a9a60]">
            {cmsText(faqContent, "eyebrow", "Въпроси")}
          </p>

          <h2 className="mb-12 text-center text-4xl font-black tracking-[-.05em] md:text-5xl">
            {cmsText(faqContent, "heading", "Всичко, което искаш да знаеш.")}
          </h2>

          <div className="divide-y divide-[#dce6dc] border-y border-[#dce6dc]">
            {cmsArray(faqContent, "items", faqs).map((f, i) => (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="flex w-full items-center justify-between gap-4 py-6 text-left text-lg font-bold"
                >
                  <span>{f.q}</span>

                  <ChevronDown
                    size={20}
                    className={`shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`}
                  />
                </button>

                {openFaq === i && (
                  <p className="max-w-2xl pb-6 leading-7 text-[#657168]">
                    {f.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {visible("qr_card_cta") && (
        <section data-cms-section="qr_card_cta" className="px-5 pb-20 md:px-10">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[2rem] bg-[#a4e6ae] p-9 md:flex-row md:items-center md:p-16">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.18em] text-[#2f7140]">
                <Link2 size={16} /> {cmsText(cta, "eyebrow", "Бъди запомнен")}
              </div>

              <h2 className="max-w-2xl text-4xl font-black leading-tight tracking-[-.05em] md:text-5xl">
                {cmsText(
                  cta,

                  "heading",

                  "Направи следващото запознанство незабравимо.",
                )}
              </h2>
            </div>

            <Link
              to={cmsText(cta, "button_url", "/")}
              className="inline-flex shrink-0 items-center gap-3 rounded-full bg-[#101813] px-7 py-4 text-sm font-bold text-white hover:bg-[#284d32]"
            >
              {cmsText(cta, "button_text", "Към началната страница")}{" "}
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
};

export default QrCardPage;
