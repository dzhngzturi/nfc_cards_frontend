import { formatEURFromCents } from "@/utils/formatPrice";
// src/pages/products/ProductDetailsPage.tsx

import React from "react";

import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Check,
  Shield,
  Smartphone,
  QrCode,
  Zap,
} from "lucide-react";

import { fetchProducts, type Product, type Variant } from "@/api/products";

import { Button } from "@/components/ui/button";

import { Card } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import { Separator } from "@/components/ui/separator";

import { Skeleton } from "@/components/ui/skeleton";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string) ||
  (import.meta.env.VITE_API_URL as string) ||
  "";

function getApiOriginFromAxiosBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/api\/?$/, "");
}

const API_ORIGIN = API_BASE_URL
  ? getApiOriginFromAxiosBaseUrl(API_BASE_URL)
  : "";

function resolveAssetUrl(pathOrUrl?: string | null) {
  if (!pathOrUrl) return "";

  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;

  if (!API_ORIGIN) return pathOrUrl;

  if (pathOrUrl.startsWith("/")) return `${API_ORIGIN}${pathOrUrl}`;

  return `${API_ORIGIN}/${pathOrUrl}`;
}

function getMinPriceCents(product: Product): number {
  const prices = (product.variants || [])

    .map((v) => v.price_cents)

    .filter((n): n is number => typeof n === "number" && !Number.isNaN(n));

  return prices.length ? Math.min(...prices) : product.price_cents;
}

const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);

  const [products, setProducts] = React.useState<Product[]>([]);

  const [product, setProduct] = React.useState<Product | null>(null);

  const [activeVariant, setActiveVariant] = React.useState<Variant | null>(
    null,
  );

  const related = React.useMemo(() => {
    if (!product) return [];

    return products.filter((p) => p.id !== product.id).slice(0, 4);
  }, [products, product]);

  React.useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        const list = await fetchProducts();

        if (!mounted) return;

        setProducts(list);

        const p = list.find((item) => item.slug === slug) ?? null;
        setProduct(p);
        setActiveVariant(p?.variants?.[0] ?? null);
      } catch (e) {
        console.error(e);

        if (!mounted) return;

        setProduct(null);

        setActiveVariant(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [slug]);

  function goNext() {
    if (!product) return;

    navigate(`/product/${product.slug}/customize`);
  }

  const frontImg = resolveAssetUrl(activeVariant?.images?.front ?? null);

  const backImg = resolveAssetUrl(activeVariant?.images?.back ?? null);

  if (loading) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-[#f6fbff]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />

          <div className="absolute top-24 right-[-140px] h-[420px] w-[420px] rounded-full bg-emerald-200/35 blur-3xl" />

          <div className="absolute bottom-[-200px] left-[-160px] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6 py-10">
          <Skeleton className="h-6 w-40 rounded-xl" />

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
            <Skeleton className="h-[520px] w-full rounded-3xl" />

            <Skeleton className="h-[520px] w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-[#f6fbff]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />

          <div className="absolute top-24 right-[-140px] h-[420px] w-[420px] rounded-full bg-emerald-200/35 blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6 py-16">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sky-700 hover:underline"
          >
            <ArrowLeft size={18} /> Назад към продуктите
          </Link>

          <h1 className="text-2xl font-bold text-slate-900 mt-6">
            Продуктът не е намерен
          </h1>

          <p className="text-slate-600 mt-2">
            Провери дали адресът съдържа валиден продуктов slug.
          </p>
        </div>
      </div>
    );
  }

  const minPrice = getMinPriceCents(product);

  const priceLabel = minPrice ? formatEURFromCents(minPrice) : "";

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f6fbff]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />

        <div className="absolute top-24 right-[-140px] h-[420px] w-[420px] rounded-full bg-emerald-200/35 blur-3xl" />

        <div className="absolute bottom-[-200px] left-[-160px] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl" />
      </div>

      <div className="relative max-w-6xl mx-auto px-6 py-10">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-sky-700 hover:underline"
        >
          <ArrowLeft size={18} /> Назад към продуктите
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* LEFT */}

          <Card className="rounded-3xl border-slate-200 overflow-hidden bg-white">
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-2">
                <Badge className="rounded-full" variant="secondary">
                  NFC / QR
                </Badge>

                {activeVariant?.is_custom_design ? (
                  <Badge className="rounded-full">Премиум</Badge>
                ) : (
                  <Badge className="rounded-full" variant="outline">
                    Стандарт
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mt-4">
                {product.name}
                {activeVariant ? ` — ${activeVariant.name}` : ""}
              </h1>

              <p className="text-slate-600 mt-3 leading-relaxed">
                {product.description}
              </p>

              <div className="mt-6 grid gap-4">
                <div className="rounded-3xl bg-white p-3 border border-slate-200 shadow-sm">
                  <div className="w-full aspect-[85.6/54] overflow-hidden rounded-2xl bg-slate-50 border border-slate-200">
                    {frontImg ? (
                      <img
                        src={frontImg}
                        alt="Front"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-slate-400">
                        Няма изображение
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-3 border border-slate-200 shadow-sm">
                  <div className="w-full aspect-[85.6/54] overflow-hidden rounded-2xl bg-slate-50 border border-slate-200">
                    {backImg ? (
                      <img
                        src={backImg}
                        alt="Back"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-slate-400">
                        Няма изображение
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* RIGHT */}

          <div className="space-y-6">
            <Card className="rounded-3xl border-slate-200 p-6 md:p-8 bg-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-slate-500">Цена</div>

                  <div className="text-3xl font-extrabold text-slate-900">
                    {formatEURFromCents(
                      activeVariant?.price_cents ?? product.price_cents,
                    )}
                  </div>

                  {(product.variants?.length ?? 0) > 1 && (
                    <div className="text-sm text-slate-600 mt-2">
                      От {priceLabel}
                    </div>
                  )}
                </div>

                <Badge variant="secondary" className="rounded-full">
                  Готова за употреба
                </Badge>
              </div>

              {product.variants && product.variants.length > 1 && (
                <div className="mt-6">
                  <div className="text-sm font-semibold text-slate-900 mb-2">
                    Избери вариант
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <Button
                        key={v.id}
                        type="button"
                        variant={
                          activeVariant?.id === v.id ? "default" : "outline"
                        }
                        className="rounded-xl"
                        onClick={() => setActiveVariant(v)}
                      >
                        {v.name} · {formatEURFromCents(v.price_cents)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <Separator className="my-6" />

              <div className="grid gap-3 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <Check className="mt-0.5" size={18} /> Еднократно плащане —
                  без месечни такси.
                </div>

                <div className="flex items-start gap-3">
                  <Check className="mt-0.5" size={18} /> Работи с iOS & Android
                  (QR fallback).
                </div>

                <div className="flex items-start gap-3">
                  <Check className="mt-0.5" size={18} /> NFC + QR за мигновено
                  споделяне.
                </div>
              </div>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Button
                  className="rounded-2xl h-12 text-base w-full"
                  onClick={goNext}
                >
                  Персонализирай и продължи
                </Button>

                <Button
                  variant="outline"
                  className="rounded-2xl h-12 text-base w-full"
                  onClick={() =>
                    document

                      .getElementById("faq")

                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  FAQ
                </Button>
              </div>
            </Card>

            {/* Compatibility (kept) */}

            <Card className="rounded-3xl border-slate-200 p-6 md:p-8 bg-white">
              <div className="grid gap-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-xl bg-slate-900 text-white p-2">
                    <Smartphone size={18} />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">
                      Съвместимост
                    </div>

                    <div className="text-sm text-slate-600 mt-1">
                      Работи с модерни и по-стари телефони.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-xl bg-slate-900 text-white p-2">
                    <QrCode size={18} />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">QR + NFC</div>

                    <div className="text-sm text-slate-600 mt-1">
                      Едно докосване или сканиране.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-xl bg-slate-900 text-white p-2">
                    <Zap size={18} />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">
                      Бързо стартиране
                    </div>

                    <div className="text-sm text-slate-600 mt-1">
                      Активираш и започваш веднага.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-xl bg-slate-900 text-white p-2">
                    <Shield size={18} />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">
                      Надеждност
                    </div>

                    <div className="text-sm text-slate-600 mt-1">
                      Стабилен профил и линк.
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* FAQ */}

        <section id="faq" className="mt-12">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
            Често задавани въпроси
          </h2>

          <Card className="mt-6 rounded-3xl border-slate-200 p-2 md:p-4 bg-white">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="q1">
                <AccordionTrigger>Има ли месечна такса?</AccordionTrigger>

                <AccordionContent>
                  Не — плащането е еднократно.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q2">
                <AccordionTrigger>Работи ли с iPhone?</AccordionTrigger>

                <AccordionContent>
                  Да — работи с iOS и Android. QR е универсален.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q3">
                <AccordionTrigger>
                  Мога ли да сменям информацията?
                </AccordionTrigger>

                <AccordionContent>
                  Да — идеята е да се обновява в реално време.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Card>
        </section>

        {/* Related */}

        {related.length > 0 && (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-6">
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                Още продукти
              </h2>

              <Link to="/products" className="text-sky-700 hover:underline">
                Виж всички
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => {
                const v = p.variants?.[0];

                const img = resolveAssetUrl(v?.images?.front ?? null);

                const price = formatEURFromCents(getMinPriceCents(p));

                return (
                  <Link key={p.id} to={`/product/${p.slug}`}>
                    <Card className="rounded-3xl border-slate-200 overflow-hidden hover:shadow-lg transition bg-white">
                      <div className="p-4">
                        <div className="w-full aspect-[85.6/54] rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
                          {img ? (
                            <img
                              src={img}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-slate-400">
                              No image
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="px-4 pb-4">
                        <div className="font-semibold text-slate-900 line-clamp-2">
                          {p.name}
                        </div>

                        <div className="text-sm text-slate-600 mt-1">
                          {p.variants?.length ? "От " : ""}
                          {price}
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetailsPage;
