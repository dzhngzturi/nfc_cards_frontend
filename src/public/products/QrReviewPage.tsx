import React, { useEffect, useState } from "react";
import { getPublicSections, type SiteSection } from "../../api/siteContent";
import { Link } from "react-router-dom";
import PageLoader from "../../components/PageLoader";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { formatEURFromCents } from "../../utils/formatPrice";
import { fetchProductsByCategorySlug, type Product } from "../../api/products";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronRight,
  MousePointerClick,
  QrCode,
  Smartphone,
  Star,
  Wifi,
  ShieldCheck,
  Sparkles,
  MessageSquareText,
} from "lucide-react";

const advantages = [
  {
    icon: MousePointerClick,
    title: "Едно докосване",
    text: "Клиентът доближава телефона до NFC табелката и отваря страницата за отзиви.",
  },
  {
    icon: QrCode,
    title: "Или един QR скан",
    text: "Удобна алтернатива за всеки телефон — без инсталиране на приложение.",
  },
  {
    icon: ShieldCheck,
    title: "Автентични мнения",
    text: "Даваш възможност на всеки клиент доброволно да сподели истинското си впечатление.",
  },
];
const steps = [
  {
    n: "01",
    title: "Избираш продукт",
    text: "Избери NFC табелка или карта, подходяща за твоя обект.",
  },
  {
    n: "02",
    title: "Свързваме профила",
    text: "Настройваме връзката към страницата за отзиви на твоя бизнес.",
  },
  {
    n: "03",
    title: "Поставяш и използваш",
    text: "Клиентите сканират или докосват, за да оставят мнение.",
  },
];
const Stars = ({ size = 19 }: { size?: number }) => (
  <span className="inline-flex gap-1 text-[#fbbc36]" aria-label="Пет звезди">
    {Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={size} fill="currentColor" strokeWidth={1} />
    ))}
  </span>
);

const QrReviewPage: React.FC = () => {
  const [cms, setCms] = useState<SiteSection[]>([]);
  const [cmsLoading, setCmsLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);
  useEffect(() => {
    let active = true;
    getPublicSections("google-reviews")
      .then((data) => {
        if (active) setCms(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setCms([]);
      })
      .finally(() => {
        if (active) setCmsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    let active = true;

    fetchProductsByCategorySlug("qr-review")
      .then((data) => {
        if (active) setProducts(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setProductsError(true);
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const section = (key: string) => cms?.find((x) => x.key === key);

  const content = (key: string): Record<string, unknown> =>
    section(key)?.content ?? {};
  const txt = (key: string, field: string, fallback: string) => {
    const value = content(key)[field];
    return typeof value === "string" ? value : fallback;
  };
  const visible = (key: string) => section(key)?.is_active !== false;

  const list = <T,>(key: string, fallback: T[]): T[] => {
    const value = content(key).items;
    return Array.isArray(value) ? (value as T[]) : fallback;
  };
  if (cmsLoading || (visible("review_gallery") && productsLoading)) {
    return <PageLoader />;
  }

  return (
    <main
      className="overflow-hidden bg-white text-[#151915]"
      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
    >
      {/* HERO: airy product-led composition */}
      {visible("review_hero") && (
        <section
          data-cms-section="review_hero"
          className="relative overflow-hidden bg-[#f4f6f1]"
        >
          <div className="mx-auto grid max-w-[1320px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.02fr] lg:gap-14 lg:py-24">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#d8e5d0] bg-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-[.18em] text-[#3e703a]">
                <span className="h-2 w-2 rounded-full bg-[#8ddd80]" />{" "}
                {txt("review_hero", "eyebrow", "NFC + QR GOOGLE REVIEWS")}
              </span>
              <h1 className="mt-7 max-w-[680px] text-[clamp(3rem,5.6vw,5.9rem)] font-black leading-[1.04] tracking-[-.065em]">
                {txt("review_hero", "heading_line1", "Повече отзиви.")}
                <br />
                <span className="text-[#5b9e58]">
                  {txt("review_hero", "heading_line2", "Повече доверие.")}
                </span>
              </h1>
              <p className="mt-7 max-w-[530px] text-base leading-8 text-[#5d675e] sm:text-lg">
                {txt(
                  "review_hero",
                  "description",
                  "Превърни всяко посещение във възможност за обратна връзка. С NFC табелка или QR код клиентите стигат до Google отзивите ти за секунди.",
                )}
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href={txt("review_hero", "button_url", "#review-showcase")}
                  className="inline-flex items-center gap-3 rounded-full bg-[#151915] px-7 py-4 text-sm font-extrabold text-white transition hover:bg-[#3b6f38]"
                >
                  {txt("review_hero", "button_text", "Разгледай продуктите")}{" "}
                  <ArrowRight size={17} />
                </a>
                <a
                  href={txt(
                    "review_hero",
                    "secondary_button_url",
                    "#how-it-works",
                  )}
                  className="inline-flex items-center gap-3 rounded-full border border-[#cad5c8] bg-white px-7 py-4 text-sm font-extrabold transition hover:border-[#5b9e58]"
                >
                  {txt("review_hero", "secondary_button_text", "Как работи")}{" "}
                  <ArrowDown size={17} />
                </a>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-bold text-[#536252]">
                <span className="flex items-center gap-2">
                  <Check size={17} className="text-[#5b9e58]" /> Без приложение
                </span>
                <span className="flex items-center gap-2">
                  <Check size={17} className="text-[#5b9e58]" /> NFC + QR
                </span>
                <span className="flex items-center gap-2">
                  <Check size={17} className="text-[#5b9e58]" /> За всеки бизнес
                </span>
              </div>
            </div>
            <div className="relative">
              <div className="absolute -right-16 -top-12 h-56 w-56 rounded-full bg-[#c4e6b4] opacity-70 blur-3xl" />
              <img
                src={resolveAssetUrl(txt(
                  "review_hero",
                  "image_url",
                  "/reviews/reviews-hero.webp",
                ))}
                alt="Телефон сканира QR стойка за Google и TripAdvisor отзиви"
                className="relative w-full rounded-[30px] object-cover shadow-[0_25px_80px_rgba(20,40,20,.12)]"
              />
              <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl sm:left-[-22px]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7f5e0]">
                  <Star fill="#72b968" color="#72b968" />
                </div>
                <div>
                  <div className="text-sm font-black">Лесно за клиента</div>
                  <div className="text-xs text-neutral-500">
                    Докосва • Сканира • Оценява
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trust strip - benefits, not fabricated statistics */}
      {visible("review_strip") && (
        <section
          data-cms-section="review_strip"
          className="border-b border-neutral-100 bg-white"
        >
          <div className="mx-auto grid max-w-[1320px] gap-4 px-5 py-9 sm:grid-cols-3 sm:px-8">
            <div className="flex items-center gap-3">
              <Wifi className="text-[#5b9e58]" />
              <span className="text-sm font-extrabold">
                {txt("review_strip", "item1", "NFC технология")}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <QrCode className="text-[#5b9e58]" />
              <span className="text-sm font-extrabold">
                {txt("review_strip", "item2", "QR код за всеки телефон")}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Smartphone className="text-[#5b9e58]" />
              <span className="text-sm font-extrabold">
                {txt("review_strip", "item3", "Без допълнителен софтуер")}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Editorial feature split */}
      {visible("review_demo") && (
        <section
          data-cms-section="review_demo"
          className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28"
        >
          <div className="relative flex min-h-[440px] items-center justify-center rounded-[32px] bg-[#eaf0e7] p-7 sm:min-h-[550px]">
            <div className="absolute left-6 top-6 rounded-full bg-white px-4 py-2 text-[11px] font-black tracking-wider">
              {txt("review_demo", "preview_label", "ПРЕГЛЕД НА ПРОЦЕСА")}
            </div>
            <div className="w-full max-w-[290px] rounded-[38px] border-[9px] border-[#202520] bg-white p-4 shadow-[0_30px_65px_rgba(0,0,0,.2)]">
              <div className="mx-auto h-5 w-24 rounded-full bg-[#202520]" />
              <div className="mt-9 flex justify-center">
                <span className="rounded-2xl bg-[#e8f5e5] p-4">
                  <MessageSquareText size={32} className="text-[#599c55]" />
                </span>
              </div>
              <p className="mt-6 text-center text-xs font-bold uppercase tracking-widest text-neutral-400">
                Примерен екран
              </p>
              <h3 className="mt-3 text-center text-xl font-black">
                {txt("review_demo", "preview_heading", "Как беше при нас?")}
              </h3>
              <p className="mt-3 text-center text-xs leading-6 text-neutral-500">
                {txt(
                  "review_demo",
                  "preview_description",
                  "Сподели мнението си за посещението.",
                )}
              </p>
              <div className="mt-6 flex justify-center">
                <Stars size={27} />
              </div>
              <div className="mt-7 rounded-xl bg-[#a9e69b] py-4 text-center text-sm font-black">
                Остави отзив
              </div>
              <p className="mt-5 text-center text-[10px] text-neutral-400">
                Демонстрация, не е активна форма
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#5b9e58]">
              {txt("review_demo", "eyebrow", "МАЛЪК ПРОДУКТ. ГОЛЯМО УДОБСТВО.")}
            </p>
            <h2 className="mt-5 max-w-xl text-4xl font-black leading-[1.12] tracking-[-.05em] sm:text-5xl">
              {txt(
                "review_demo",
                "heading_line1",
                "Направи оставянето на отзив",
              )}
              <span className="text-[#5b9e58]">
                {txt("review_demo", "heading_accent", "естествена част")}
              </span>{" "}
              {txt("review_demo", "heading_line2", "от посещението.")}
            </h2>
            <p className="mt-6 max-w-lg text-base leading-8 text-neutral-600">
              {txt(
                "review_demo",
                "description",
                "Без клиентът да търси бизнеса ти в Google. Постави NFC продукта на видно място и улесни достъпа до страницата за оценка.",
              )}
            </p>
            <div className="mt-8 space-y-4">
              {[
                "На рецепцията",
                "На касата",
                "На масата в заведението",
                "В офиса или търговския обект",
              ].map((t) => (
                <div
                  key={t}
                  className="flex items-center gap-3 border-b border-neutral-100 pb-3 text-sm font-bold"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e8f5e5]">
                    <Check size={15} className="text-[#5b9e58]" />
                  </span>
                  {t}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {visible("review_benefits") && (
        <section
          data-cms-section="review_benefits"
          className="bg-[#f7f9f5] py-20 lg:py-28"
        >
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#5b9e58]">
                {txt("review_benefits", "eyebrow", "ПРЕДИМСТВА")}
              </p>
              <h2 className="mt-4 text-4xl font-black tracking-[-.05em] sm:text-5xl">
                {txt(
                  "review_benefits",
                  "heading_line1",
                  "Едно просто решение.",
                )}
                <br />
                {txt("review_benefits", "heading_line2", "Много възможности.")}
              </h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {list(
                "review_benefits",
                advantages.map(({ title, text }) => ({ title, text })),
              ).map(({ title, text }, index) => (
                <article
                  key={title}
                  className="rounded-[28px] border border-[#e5eae2] bg-white p-8 shadow-sm"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8f5e5] text-[#5b9e58]">
                    {React.createElement(
                      [MousePointerClick, QrCode, ShieldCheck][index % 3],
                      { size: 26 },
                    )}
                  </div>
                  <h3 className="mt-9 text-xl font-black">{title}</h3>
                  <p className="mt-4 text-sm leading-7 text-neutral-600">
                    {text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {visible("review_steps") && (
        <section
          data-cms-section="review_steps"
          id="how-it-works"
          className="bg-[#111813] py-20 text-white lg:py-28"
        >
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-black uppercase tracking-[.2em] text-[#a9e69b]">
                  {txt("review_steps", "eyebrow", "КАК РАБОТИ")}
                </p>
                <h2 className="mt-4 max-w-xl text-4xl font-black tracking-[-.05em] sm:text-5xl">
                  {txt("review_steps", "heading_line1", "Три стъпки.")}{" "}
                  <span className="text-[#a9e69b]">
                    {txt("review_steps", "heading_line2", "Толкова е лесно.")}
                  </span>
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-7 text-neutral-400">
                {txt(
                  "review_steps",
                  "description",
                  "От избора на продукт до първото сканиране — процесът е лесен за теб и твоите клиенти.",
                )}
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {list("review_steps", steps).map((s) => (
                <div
                  key={s.n}
                  className="rounded-[26px] border border-white/15 bg-white/[.04] p-8"
                >
                  <span className="text-5xl font-black text-[#a9e69b]">
                    {s.n}
                  </span>
                  <h3 className="mt-12 text-xl font-black">{s.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-neutral-400">
                    {s.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {visible("review_trust") && (
        <section
          data-cms-section="review_trust"
          className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28"
        >
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#5b9e58]">
              {txt("review_trust", "eyebrow", "ЗАЩО ОТЗИВИТЕ СА ВАЖНИ")}
            </p>
            <h2 className="mt-5 text-4xl font-black tracking-[-.05em] sm:text-5xl">
              {txt("review_trust", "heading_line1", "Доверието започва с")}
              <span className="text-[#5b9e58]">
                {txt("review_trust", "heading_line2", "истински мнения.")}
              </span>
            </h2>
            <p className="mt-6 text-base leading-8 text-neutral-600">
              {txt(
                "review_trust",
                "description",
                "Отзивите помагат на новите клиенти да се ориентират, а на теб — да разбираш по-добре техните очаквания. NFC продуктът просто улеснява достъпа до мястото, където могат да оставят оценка.",
              )}
            </p>
            <a
              href="#review-showcase"
              className="mt-8 inline-flex items-center gap-2 text-sm font-black underline underline-offset-4"
            >
              Избери решение <ChevronRight size={17} />
            </a>
          </div>
          <div className="rounded-[32px] bg-[#e9f2e6] p-8 sm:p-12">
            <div className="rounded-[25px] bg-white p-7 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Примерен отзив</p>
                  <p className="mt-2 font-black">Мнение от клиент</p>
                </div>
                <div className="rounded-full bg-[#eaf6e6] p-3">
                  <Sparkles className="text-[#5b9e58]" />
                </div>
              </div>
              <div className="mt-6">
                <Stars />
              </div>
              <div className="mt-5 space-y-3">
                <div className="h-3 w-full rounded-full bg-neutral-100" />
                <div className="h-3 w-5/6 rounded-full bg-neutral-100" />
                <div className="h-3 w-2/3 rounded-full bg-neutral-100" />
              </div>
              <div className="mt-7 rounded-xl bg-[#f2f7ef] p-4 text-xs leading-6 text-neutral-500">
                Илюстрация на отзив. Не представлява реална клиентска оценка.
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dynamic products from the public catalog API. */}
      {visible("review_gallery") && (
        <section
          data-cms-section="review_gallery"
          id="review-showcase"
          className="bg-white py-20 lg:py-28"
        >
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#5b9e58]">
              {txt("review_gallery", "eyebrow", "ПРОДУКТОВА ГАЛЕРИЯ")}
            </p>
            <div className="mt-4 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <h2 className="max-w-2xl text-4xl font-black tracking-[-.05em] sm:text-5xl">
                {txt("review_gallery", "heading_line1", "Една стойка.")}{" "}
                <span className="text-[#5b9e58]">
                  {txt(
                    "review_gallery",
                    "heading_line2",
                    "Различни възможности.",
                  )}
                </span>
              </h2>
              <p className="max-w-sm text-sm leading-7 text-neutral-600">
                {txt(
                  "review_gallery",
                  "description",
                  "Три решения за повече обратна връзка и по-лесен достъп до социалните ти профили.",
                )}
              </p>
            </div>
            <div className="mt-12">
              {productsError ? (
                <p className="py-10 text-center text-neutral-500">
                  Продуктите временно не са достъпни.
                </p>
              ) : products.length === 0 ? (
                <p className="py-10 text-center text-neutral-500">
                  Все още няма добавени продукти в тази категория.
                </p>
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {products.map((product) => {
                    const firstVariant = product.variants[0];
                    const image = resolveAssetUrl(
                      product.variants.find((variant) => variant.images?.front)
                        ?.images?.front,
                    );
                    const priceCents =
                      firstVariant?.price_cents ?? product.price_cents;

                    const price =
                      typeof priceCents === "number"
                        ? formatEURFromCents(priceCents)
                        : null;

                    return (
                      <article
                        key={product.id}
                        className="group overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_14px_40px_rgba(0,0,0,.055)] transition hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(0,0,0,.1)]"
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-[#f3f3f3]">
                          {image ? (
                            <img
                              src={image}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                              Няма изображение
                            </div>
                          )}
                        </div>
                        <div className="p-7">
                          <span className="text-xs font-bold uppercase tracking-widest text-[#5b9e58]">
                            {product.category?.name ?? "Google Reviews"}
                          </span>
                          <h3 className="mt-2 text-2xl font-black">
                            {product.name}
                          </h3>
                          <p className="mt-3 text-sm leading-7 text-neutral-600">
                            {product.description ?? ""}
                          </p>
                          <div className="mt-6 border-t border-neutral-100 pt-5">
                            <p className="mb-4 text-xs font-bold text-neutral-500">
                              {price
                                ? `Цена от: ${price}`
                                : "Цена при запитване"}
                            </p>
                            <Link
                              to={`/product/${product.slug}`}
                              className="flex items-center justify-between rounded-full bg-[#151915] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#3b6f38]"
                            >
                              Разгледай продукта <ChevronRight size={17} />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {visible("review_cta") && (
        <section data-cms-section="review_cta" className="px-5 py-20 sm:px-8">
          <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-8 rounded-[32px] bg-[#a9e69b] p-9 sm:p-14 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[.2em] text-[#2c612a]">
                {txt("review_cta", "eyebrow", "ГОТОВ ЛИ СИ?")}
              </p>
              <h2 className="mt-3 max-w-2xl text-3xl font-black leading-tight tracking-[-.05em] sm:text-5xl">
                {txt(
                  "review_cta",
                  "heading",
                  "Помогни на клиентите си да споделят мнението си.",
                )}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#375f35]">
                {txt(
                  "review_cta",
                  "description",
                  "Избери NFC или QR продукт и направи достъпа до отзивите по-лесен.",
                )}
              </p>
            </div>
            <a
              href={txt("review_cta", "button_url", "#review-showcase")}
              className="inline-flex shrink-0 items-center gap-3 rounded-full bg-[#151915] px-7 py-4 text-sm font-black text-white hover:bg-[#31552d]"
            >
              {txt("review_cta", "button_text", "Виж продуктите")}{" "}
              <ArrowRight size={18} />
            </a>
          </div>
          <p className="mx-auto mt-6 max-w-[1320px] text-xs leading-6 text-neutral-500">
            NFC Cards не е свързан с Google. Отзивите са доброволни и не се
            гарантира определен брой или рейтинг.
          </p>
        </section>
      )}
    </main>
  );
};
export default QrReviewPage;
