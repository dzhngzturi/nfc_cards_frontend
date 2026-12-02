// src/pages/CheckoutPage.tsx
import React from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import api from "@/api/client";
import { fetchProducts, type Product, type Variant } from "@/api/products";
import {
  getOrderDraftForProduct,
  clearOrderDraft,
} from "@/features/commerce/orderDraft";
import type { OrderDraft } from "@/features/commerce/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/api/errors";

type PersonalizationDraft = {
  full_name: string;
  company: string;
  font_size_name: number;
  font_size_company: number;
  font_color: "white" | "black";
  logoBackFile: File | null;
};

type CardCustomization = {
  personName: string;
  companyName: string;
  fontSizeName: number;
  fontSizeCompany: number;
  fontColor: "white" | "black";
  backLogoUrl?: string;
  backLogoPath?: string;
};

function resolveUploadUrl(url: string) {
  if (/^https?:\/\//i.test(url)) return url;
  const base = String(import.meta.env.VITE_API_BASE_URL || "").replace(
    /\/api\/?$/,
    "",
  );
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function centsToEur(cents: number) {
  return (cents / 100).toFixed(2);
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function normalizePhone(raw: string) {
  const s = raw.trim().replace(/\s+/g, "");
  const plus = s.startsWith("+") ? "+" : "";
  const digits = s.replace(/[^\d]/g, "");
  return plus + digits;
}

function isValidPhone(phoneRaw: string) {
  const p = normalizePhone(phoneRaw);
  const digits = p.startsWith("+") ? p.slice(1) : p;
  if (digits.length < 8 || digits.length > 15) return false;
  if (!/^\d+$/.test(digits)) return false;
  return true;
}

type FieldKey = "name" | "email" | "phone" | "address";

type PaymentMethod = "cash_on_delivery" | "bank_transfer";

type PaymentMethods = Record<PaymentMethod, boolean>;

const CheckoutPage: React.FC = () => {
  const { variantId } = useParams<{ variantId: string }>();
  const checkoutKey = variantId ?? "";
  const legacyVariantId = /^\d+$/.test(checkoutKey)
    ? Number(checkoutKey)
    : null;

  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = React.useState(true);
  const [product, setProduct] = React.useState<Product | null>(null);
  const [variant, setVariant] = React.useState<Variant | null>(null);
  const [savedDraft, setSavedDraft] = React.useState<OrderDraft | null>(null);

  const draft = (location.state as { draft?: PersonalizationDraft } | null)
    ?.draft;
  const [backPreview, setBackPreview] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!draft?.logoBackFile) {
      setBackPreview(null);
      return;
    }
    const url = URL.createObjectURL(draft.logoBackFile);
    setBackPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draft?.logoBackFile]);

  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [shippingAddress, setShippingAddress] = React.useState("");

  const [touched, setTouched] = React.useState<Record<FieldKey, boolean>>({
    name: false,
    email: false,
    phone: false,
    address: false,
  });

  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const [paymentMethods, setPaymentMethods] =
    React.useState<PaymentMethods | null>(null);

  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod | null>(null);

  const [paymentError, setPaymentError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    api
      .get("/public/payment-methods")
      .then(({ data }) => {
        if (!active) return;

        const methods: PaymentMethods = data.payment_methods;
        setPaymentMethods(methods);

        setPaymentMethod((current) => {
          if (current && methods[current]) return current;
          if (methods.cash_on_delivery) return "cash_on_delivery";
          if (methods.bank_transfer) return "bank_transfer";
          return null;
        });
      })
      .catch(() => {
        if (active) {
          setPaymentError("Не успяхме да заредим начините на плащане.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load product + variant
  React.useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        const list = await fetchProducts();
        if (!mounted) return;

        const p =
          legacyVariantId !== null
            ? (list.find((item) =>
                item.variants?.some((v) => v.id === legacyVariantId),
              ) ?? null)
            : (list.find((item) => item.slug === checkoutKey) ?? null);
        const stored = p ? getOrderDraftForProduct(p.slug) : null;
        const v =
          p?.variants?.find(
            (item) =>
              item.id === (legacyVariantId ?? stored?.product_variant_id),
          ) ?? null;

        setProduct(p);
        setVariant(v);
        setSavedDraft(stored);
      } catch (e) {
        console.error(e);
        if (!mounted) return;
        setProduct(null);
        setVariant(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [checkoutKey, legacyVariantId]);

  const qty = savedDraft?.quantity ?? 1;
  const unitPriceCents = Number(
    variant?.price_cents ?? product?.price_cents ?? 0,
  );
  const hasValidSelection =
    !!product &&
    (!product.variants?.length || !!variant) &&
    Number.isFinite(unitPriceCents) &&
    unitPriceCents >= 0;
  const subtotalCents = unitPriceCents * qty;
  const shippingCents = 0;
  const totalCents = subtotalCents + shippingCents;

  const errors = React.useMemo(() => {
    const e: Partial<Record<FieldKey, string>> = {};

    if (!customerName.trim()) e.name = "Задължително поле";
    else if (customerName.trim().length < 2) e.name = "Минимум 2 символа";

    if (!customerEmail.trim()) e.email = "Задължително поле";
    else if (!isValidEmail(customerEmail)) e.email = "Невалиден email";

    if (!customerPhone.trim()) e.phone = "Задължително поле";
    else if (!isValidPhone(customerPhone))
      e.phone = "Невалиден телефон (8–15 цифри)";

    if (!shippingAddress.trim()) e.address = "Задължително поле";
    else if (shippingAddress.trim().length < 6)
      e.address = "Адресът е твърде кратък";

    return e;
  }, [customerName, customerEmail, customerPhone, shippingAddress]);

  const canSubmit =
    hasValidSelection &&
    !submitting &&
    !errors.name &&
    !errors.email &&
    !errors.phone &&
    !errors.address &&
    !!paymentMethod &&
    !!paymentMethods?.[paymentMethod];

  function markAllTouched() {
    setTouched({ name: true, email: true, phone: true, address: true });
  }

  async function submitOrder() {
    if (!product || !hasValidSelection) return;

    setSubmitError(null);

    // if invalid -> show inline messages (no alert)
    if (!canSubmit) {
      markAllTouched();
      return;
    }

    try {
      setSubmitting(true);
      let customization: CardCustomization | Record<string, unknown> | null =
        null;
      if (savedDraft?.customization.type === "review") {
        customization = {
          business_name: savedDraft.customization.data.business_name,
          destination_url: savedDraft.customization.data.destination_url,
          ...(savedDraft.customization.data.logo_url
            ? { logo_url: savedDraft.customization.data.logo_url }
            : {}),
          ...(savedDraft.customization.data.logo_path
            ? { logo_path: savedDraft.customization.data.logo_path }
            : {}),
        };
      } else if (draft || savedDraft?.customization.type === "nfc_card") {
        const cardData =
          draft ??
          (savedDraft?.customization.type === "nfc_card"
            ? { ...savedDraft.customization.data, logoBackFile: null }
            : null);
        if (cardData) {
          const card: CardCustomization = {
            personName: cardData.full_name.trim(),
            companyName: cardData.company.trim(),
            fontSizeName: cardData.font_size_name,
            fontSizeCompany: cardData.font_size_company,
            fontColor: cardData.font_color,
          };
          if (savedDraft?.customization.type === "nfc_card") {
            card.backLogoUrl = savedDraft.customization.data.back_logo_url;
            card.backLogoPath = savedDraft.customization.data.back_logo_path;
          }
          if (cardData.logoBackFile) {
            const form = new FormData();
            form.append("file", cardData.logoBackFile);
            const upload = await api.post<{ url: string; path: string }>(
              "/uploads",
              form,
            );
            card.backLogoUrl = resolveUploadUrl(upload.data.url);
            card.backLogoPath = upload.data.path;
          }
          customization = card;
        }
      }

      const payload = {
        currency: "EUR",
        payment_method: paymentMethod,
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: normalizePhone(customerPhone),
        shipping_address: shippingAddress.trim(),
        items: [
          {
            product_id: product.id,
            ...(variant ? { product_variant_id: variant.id } : {}),
            quantity: qty,
            customization: customization ? JSON.stringify(customization) : null,
          },
        ],
      };

      // API client handles base URL
      const res = await api.post("/orders", payload);
      const data = res.data;

      const orderId = data?.order?.id ?? null;
      if (orderId) {
        clearOrderDraft();
        navigate(`/order-success/${orderId}`);
      } else {
        setSubmitError(
          "Поръчката е изпратена, но не получихме номер. Моля, свържете се с нас, преди да опитате отново.",
        );
      }
    } catch (e: unknown) {
      console.error(e);

      setSubmitError(getApiErrorMessage(e, "Грешка при поръчка. Опитай пак."));
    } finally {
      setSubmitting(false);
    }
  }

  if (!checkoutKey) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        Невалиден адрес за поръчка.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6fbff]">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="text-slate-600">Зареждане…</div>
        </div>
      </div>
    );
  }

  if (!hasValidSelection || !product) {
    return (
      <div className="min-h-screen bg-[#f6fbff]">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
          <p className="text-slate-600 mt-2">
            Продуктът/вариантът не е намерен.
          </p>
          <Link className="text-sky-700 hover:underline" to="/products">
            Назад към продуктите
          </Link>
        </div>
      </div>
    );
  }

  const showCustomization =
    !!draft ||
    (savedDraft?.customization.type !== "none" && !!savedDraft) ||
    !!variant?.is_custom_design;
  const customization = draft
    ? {
        personName: draft.full_name,
        companyName: draft.company,
        backLogoUrl: backPreview,
      }
    : savedDraft?.customization.type === "nfc_card"
      ? {
          personName: savedDraft.customization.data.full_name,
          companyName: savedDraft.customization.data.company,
          backLogoUrl: savedDraft.customization.data.back_logo_url ?? null,
        }
      : null;
  const reviewCustomization =
    savedDraft?.customization.type === "review"
      ? savedDraft.customization.data
      : null;

  return (
    <div className="min-h-screen bg-[#f6fbff] relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="absolute top-24 right-[-140px] h-[420px] w-[420px] rounded-full bg-emerald-200/35 blur-3xl" />
      </div>

      <div className="relative max-w-6xl mx-auto px-6 py-10">
        <Link
          to={`/product/${product.slug}`}
          className="inline-flex items-center gap-2 text-sky-700 hover:underline"
        >
          <ArrowLeft size={18} /> Назад към продукта
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* LEFT: summary */}
          <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8">
            <h1 className="text-3xl font-extrabold text-slate-900">Checkout</h1>
            <p className="text-slate-600 mt-2">
              {product.name}
              {variant ? (
                <>
                  {" "}
                  — <span className="font-medium">{variant.name}</span>
                </>
              ) : null}
            </p>

            <Separator className="my-6" />

            <div className="grid gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Количество</span>
                <span className="font-medium text-slate-900">{qty}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Ед. цена</span>
                <span className="font-medium text-slate-900">
                  {centsToEur(unitPriceCents)} €
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Доставка</span>
                <span className="font-medium text-slate-900">
                  {centsToEur(shippingCents)} €
                </span>
              </div>

              <Separator className="my-2" />

              <div className="flex items-center justify-between">
                <span className="text-slate-700 font-semibold">Общо</span>
                <span className="text-slate-900 font-extrabold text-lg">
                  {centsToEur(totalCents)} €
                </span>
              </div>
            </div>

            {showCustomization ? (
              <>
                <Separator className="my-6" />
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-bold text-slate-900">
                    Персонализация
                  </div>
                  <button
                    className="text-sm text-sky-700 hover:underline"
                    onClick={() =>
                      navigate(`/product/${product.slug}/customize`)
                    }
                  >
                    {customization || reviewCustomization
                      ? "Редактирай"
                      : "Добави"}
                  </button>
                </div>

                {reviewCustomization ? (
                  <div className="mt-4 text-sm text-slate-700 space-y-2">
                    <div>
                      <span className="text-slate-500">Бизнес: </span>
                      <strong>{reviewCustomization.business_name}</strong>
                    </div>
                    <div className="break-all">
                      <span className="text-slate-500">Линк: </span>
                      {reviewCustomization.destination_url}
                    </div>
                  </div>
                ) : customization ? (
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                      <div className="text-xs text-slate-500 px-3 pt-3">
                        Предна страна
                      </div>
                      <div className="p-3">
                        <div className="w-full aspect-[85.6/54] rounded-xl overflow-hidden border border-slate-200 bg-white">
                          <div className="h-full w-full flex items-center justify-center text-slate-400 text-xs">
                            Няма изображение
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                      <div className="text-xs text-slate-500 px-3 pt-3">
                        Задна страна
                      </div>
                      <div className="p-3">
                        <div className="w-full aspect-[85.6/54] rounded-xl border border-slate-200 bg-white flex items-center justify-center">
                          <div className="w-16 h-16 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
                            {customization.backLogoUrl ? (
                              <img
                                src={customization.backLogoUrl}
                                alt="Back logo"
                                className="h-full w-full object-contain p-2"
                              />
                            ) : (
                              <div className="text-slate-400 text-[10px] text-center px-1">
                                Няма лого
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {(customization.personName ||
                      customization.companyName) && (
                      <div className="col-span-2 text-sm text-slate-700">
                        <div>
                          <span className="text-slate-500">Име:</span>{" "}
                          <span className="font-semibold">
                            {customization.personName || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Фирма:</span>{" "}
                          <span className="font-semibold">
                            {customization.companyName || "—"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 text-sm text-slate-600">
                    Няма персонализация (по избор).
                  </div>
                )}
              </>
            ) : null}

            <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={16} /> Поръчката се изпраща за потвърждение.
              Няма абонамент.
            </div>
          </Card>

          {/* RIGHT: form + CTA */}
          <div className="space-y-6">
            <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8">
              <div className="text-xl font-extrabold text-slate-900">
                Данни за контакт
              </div>
              <div className="text-sm text-slate-600 mt-1">
                Полетата със * са задължителни.
              </div>

              <Separator className="my-6" />

              {submitError && (
                <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {submitError}
                </div>
              )}

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label>
                    Име <span className="text-rose-600">*</span>
                  </Label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    placeholder="Вашето име"
                    aria-invalid={touched.name && !!errors.name}
                  />
                  {touched.name && errors.name && (
                    <div className="text-xs text-rose-600">{errors.name}</div>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>
                    Email <span className="text-rose-600">*</span>
                  </Label>
                  <Input
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    placeholder="name@email.com"
                    aria-invalid={touched.email && !!errors.email}
                  />
                  {touched.email && errors.email && (
                    <div className="text-xs text-rose-600">{errors.email}</div>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>
                    Телефон <span className="text-rose-600">*</span>
                  </Label>
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    placeholder="+359..."
                    aria-invalid={touched.phone && !!errors.phone}
                  />
                  {touched.phone && errors.phone && (
                    <div className="text-xs text-rose-600">{errors.phone}</div>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>
                    Адрес за доставка <span className="text-rose-600">*</span>
                  </Label>
                  <Input
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                    placeholder="Град, адрес..."
                    aria-invalid={touched.address && !!errors.address}
                  />
                  {touched.address && errors.address && (
                    <div className="text-xs text-rose-600">
                      {errors.address}
                    </div>
                  )}
                </div>

                {/* little helper if some required missing */}
                {!canSubmit &&
                  (touched.name ||
                    touched.email ||
                    touched.phone ||
                    touched.address) && (
                    <div className="text-xs text-slate-500">
                      Попълни задължителните полета, за да продължиш.
                    </div>
                  )}
              </div>
            </Card>
            // PAYMENT METHODS
            <Card className="rounded-3xl border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold text-slate-900">
                Начин на плащане
              </h2>

              <div className="mt-4 space-y-3">
                {paymentError && (
                  <p role="alert" className="text-sm text-red-600">
                    {paymentError}
                  </p>
                )}

                {!paymentMethods && !paymentError && (
                  <p className="text-sm text-slate-500">Зареждане...</p>
                )}

                {paymentMethods &&
                  (
                    [
                      ["cash_on_delivery", "Наложен платеж"],
                      ["bank_transfer", "Банков превод"],
                    ] as const
                  )
                    .filter(([key]) => paymentMethods[key])
                    .map(([key, label]) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4"
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          checked={paymentMethod === key}
                          onChange={() => setPaymentMethod(key)}
                          className="accent-black"
                        />
                        <span className="font-medium">{label}</span>
                      </label>
                    ))}
              </div>
            </Card>
            <div className="sticky bottom-4">
              <Card className="rounded-3xl border-slate-200 p-4 bg-white/90 backdrop-blur">
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    className="rounded-2xl h-12 text-base w-full"
                    onClick={submitOrder}
                    disabled={
                      submitting ||
                      !paymentMethod ||
                      !paymentMethods?.[paymentMethod]
                    }
                  >
                    {submitting ? "Изпращане…" : "Потвърди поръчката"}
                  </Button>

                  <Button
                    variant="outline"
                    className="rounded-2xl h-12 text-base w-full"
                    onClick={() =>
                      navigate(`/product/${product.slug}/customize`)
                    }
                  >
                    Персонализация
                  </Button>
                </div>
              </Card>
            </div>
            <div className="text-xs text-slate-500">
              С натискане на “Потвърди поръчката” приемаш условията и политиката
              за поверителност.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
