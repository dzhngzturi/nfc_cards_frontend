import React from "react";
import { isAxiosError } from "axios";
import {
  getOrCreateOrderKey,
  clearPendingOrderKey,
} from "@/features/commerce/orderIdempotency";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Truck, Landmark } from "lucide-react";
import {
  createOrder,
  getPaymentMethods,
  type PaymentMethod,
  type PaymentMethods,
  type CreateOrderPayload,
} from "@/api/orders";
import { useProducts } from "@/hooks/useProducts";
import PageLoader from "@/components/PageLoader";
import { clearCart, getCart, type CartItem } from "@/features/commerce/cart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEURFromCents } from "@/utils/formatPrice";
import {
  resolveCartRows,
  summarizeCartPricing,
} from "@/features/commerce/cartPricing";
import { toOrderItemsPayload } from "@/features/commerce/orderPayload";
import { getTemporaryUploadError } from "@/features/commerce/temporaryUploads";
import { getApiValidationErrorMessage } from "@/api/errors";

const paymentOptions: {
  value: PaymentMethod;
  label: string;
  description: string;
}[] = [
  {
    value: "cash_on_delivery",
    label: "Наложен платеж",
    description: "Плащане при получаване на поръчката.",
  },
  {
    value: "bank_transfer",
    label: "Банков превод",
    description: "Плащане по банков път след получаване на инструкции.",
  },
];

const normalizePhone = (value: string) => {
  const raw = value.trim().replace(/\s+/g, "");
  return (raw.startsWith("+") ? "+" : "") + raw.replace(/\D/g, "");
};

export default function CartCheckoutPage() {
  const navigate = useNavigate();
  const [items] = React.useState<CartItem[]>(() => getCart());
  const { products, loading, error: productsError } = useProducts();
  const loadError = productsError
    ? "Не успяхме да заредим продуктите. Опитай отново."
    : "";
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [attempted, setAttempted] = React.useState(false);
  const submittingRef = React.useRef(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");
  const [paymentMethods, setPaymentMethods] =
    React.useState<PaymentMethods | null>(null);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod | null>(null);
  const [paymentLoading, setPaymentLoading] = React.useState(true);
  const [paymentError, setPaymentError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    getPaymentMethods()
      .then((methods) => {
        if (!active) return;

        setPaymentMethods(methods);

        setPaymentMethod((current) =>
          current && methods[current]
            ? current
            : (paymentOptions.find((option) => methods[option.value])?.value ??
              null),
        );

        setPaymentError("");
      })
      .catch(() => {
        if (active) {
          setPaymentError(
            "Не успяхме да заредим начините на плащане. Презареди страницата.",
          );
        }
      })
      .finally(() => {
        if (active) setPaymentLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const rows = resolveCartRows(items, products);
  const { total, error: pricingError } = summarizeCartPricing(rows);
  const allValid = !loading && !loadError && total !== null;
  const uploadIssue = items.some((item) =>
    Boolean(getTemporaryUploadError(item.customization)),
  );

  const errors = {
    name: name.trim().length < 2 ? "Въведи име (минимум 2 символа)." : "",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "Въведи валиден имейл."
      : "",
    phone: !/^\+?\d{8,15}$/.test(normalizePhone(phone))
      ? "Въведи валиден телефон (8–15 цифри)."
      : "",
    address:
      address.trim().length < 6 ? "Въведи адрес (минимум 6 символа)." : "",
  };
  const validCustomer = Object.values(errors).every((e) => !e);

  const canSubmitOrder =
    allValid &&
    !uploadIssue &&
    !submitting &&
    !paymentLoading &&
    !paymentError &&
    paymentMethod !== null &&
    paymentMethods?.[paymentMethod] === true;

  async function submitOrder() {
    setAttempted(true);
    if (submittingRef.current) return;
    if (items.some((item) => getTemporaryUploadError(item.customization))) {
      setSubmitError("Върни се в количката и качи невалидните лога отново.");
      return;
    }
    if (
      submittingRef.current ||
      !canSubmitOrder ||
      !validCustomer ||
      !paymentMethod
    )
      return;
    // Validate the actual snapshot before creating an idempotency key.
    let orderItems: CreateOrderPayload["items"];
    try {
      orderItems = toOrderItemsPayload(items);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Невалидни артикули.");
      return;
    }
    submittingRef.current = true;
    setSubmitError("");
    setSubmitting(true);
    try {
      const payload: CreateOrderPayload = {
        idempotency_key: getOrCreateOrderKey(),
        currency: "EUR",
        payment_method: paymentMethod,
        customer_name: name.trim(),
        customer_email: email.trim(),
        customer_phone: normalizePhone(phone),
        shipping_address: address.trim(),
        items: orderItems,
      };
      const order = await createOrder(payload);
      const orderId = order?.id;
      if (
        typeof orderId !== "number" ||
        !Number.isSafeInteger(orderId) ||
        orderId <= 0
      ) {
        setSubmitError(
          "Поръчката може да е създадена, но не получихме номер. Свържи се с нас, преди да опиташ повторно.",
        );
        return;
      }
      try {
        clearCart();
        clearPendingOrderKey(payload.idempotency_key);
      } catch (err) {
        console.error("Cart cleanup failed", err);
      }
      navigate(`/order-success/${orderId}`, { replace: true });
    } catch (error: unknown) {
      console.error(error);

      if (isAxiosError(error) && error.response?.status === 409) {
        setSubmitError(
          "Има конфликт с предишна заявка. Възстанови първоначалните данни или се свържи с нас, преди да направиш нова поръчка.",
        );
        return;
      }

      if (
        isAxiosError(error) &&
        (!error.response || error.response.status >= 500)
      ) {
        setSubmitError(
          "Не получихме потвърждение от сървъра. Поръчката може да е записана. Опитай отново със същите данни.",
        );
        return;
      }

      setSubmitError(
        getApiValidationErrorMessage(
          error,
          "Не успяхме да изпратим поръчката. Опитай отново.",
        ),
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (loading || paymentLoading) {
    return <PageLoader />;
  }
  return (
    <main className="min-h-screen bg-[#f7f7f5] px-4 py-10 text-[#111] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/cart"
          className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
        >
          <ArrowLeft size={16} /> Назад към количката
        </Link>
        <h1 className="mt-7 text-3xl font-bold">Завършване на поръчката</h1>
        <p className="mt-2 text-neutral-600">
          Една поръчка за всички избрани продукти.
        </p>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card className="rounded-2xl border-neutral-200 bg-white p-6">
            <h2 className="text-xl font-bold">Данни за контакт</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Всички полета са задължителни.
            </p>
            <Separator className="my-5" />
            <div className="grid gap-4">
              {(
                [
                  ["Име", name, setName, "name", "Вашето име"],
                  ["Имейл", email, setEmail, "email", "name@email.com"],
                  ["Телефон", phone, setPhone, "phone", "+359..."],
                  [
                    "Адрес за доставка",
                    address,
                    setAddress,
                    "address",
                    "Град, улица, номер",
                  ],
                ] as const
              ).map(([label, value, setter, key, placeholder]) => (
                <div key={key} className="grid gap-2">
                  <Label htmlFor={`cart-checkout-${key}`}>{label} *</Label>
                  <Input
                    id={`cart-checkout-${key}`}
                    value={value}
                    disabled={submitting}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={placeholder}
                    aria-invalid={attempted && !!errors[key]}
                  />
                  {attempted && errors[key] && (
                    <p className="text-xs text-red-600">{errors[key]}</p>
                  )}
                </div>
              ))}
            </div>
            <Separator className="my-6" />
            <h2 className="text-xl font-bold">Начин на плащане</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Избери как предпочиташ да платиш.
            </p>
            {paymentError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {paymentError}
              </p>
            )}
            {!paymentError && paymentMethods && (
              <div
                className="mt-4 grid gap-3"
                role="radiogroup"
                aria-label="Начин на плащане"
              >
                {paymentOptions
                  .filter((option) => paymentMethods[option.value])
                  .map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${paymentMethod === option.value ? "border-black bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"}`}
                    >
                      <input
                        type="radio"
                        disabled={submitting}
                        name="payment_method"
                        value={option.value}
                        checked={paymentMethod === option.value}
                        onChange={() => setPaymentMethod(option.value)}
                        className="mt-1 accent-black"
                      />
                      {option.value === "cash_on_delivery" ? (
                        <Truck size={20} className="mt-0.5 shrink-0" />
                      ) : (
                        <Landmark size={20} className="mt-0.5 shrink-0" />
                      )}
                      <span>
                        <span className="block text-sm font-semibold">
                          {option.label}
                        </span>
                        <span className="mt-1 block text-xs text-neutral-500">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  ))}
                {!paymentOptions.some(
                  (option) => paymentMethods[option.value],
                ) && (
                  <p role="alert" className="text-sm text-red-600">
                    В момента няма наличен начин на плащане.
                  </p>
                )}
              </div>
            )}
          </Card>
          <div>
            <Card className="rounded-2xl border-neutral-200 bg-white p-6">
              <h2 className="text-xl font-bold">Вашата поръчка</h2>
              <Separator className="my-4" />
              {loadError && (
                <p role="alert" className="text-sm text-red-600">
                  {loadError}
                </p>
              )}
              {items.length === 0 && (
                <p className="text-sm text-neutral-500">Количката е празна.</p>
              )}
              <div className="space-y-4">
                {rows.map(({ item, product, variant, lineTotal, issue }) => (
                  <div key={item.cart_item_id} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {product?.name ?? item.product_slug}
                        </p>
                        {variant && (
                          <p className="text-neutral-500">{variant.name}</p>
                        )}
                        <p className="text-neutral-500">{item.quantity} бр.</p>
                        {item.customization.type === "review" && (
                          <p className="text-neutral-500">
                            Бизнес: {item.customization.data.business_name}
                          </p>
                        )}
                        {item.customization.type === "nfc_card" && (
                          <p className="text-neutral-500">
                            Име: {item.customization.data.full_name} · Фирма:{" "}
                            {item.customization.data.company}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-semibold">
                        {lineTotal !== null
                          ? formatEURFromCents(lineTotal)
                          : "Недостъпен"}
                      </span>
                    </div>
                    {issue && !loadError && (
                      <p className="mt-1 text-xs text-red-600">
                        {issue}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-bold">
                <span>Общо</span>
                <span>{allValid && total !== null ? formatEURFromCents(total) : "—"}</span>
              </div>
              <p className="mt-2 text-xs text-neutral-500">
                Окончателната цена се потвърждава от сървъра. Доставката се
                уточнява при потвърждение.
              </p>
              {!loadError && items.length > 0 && pricingError && (
                <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {pricingError}{" "}
                  <Link to="/cart" className="font-semibold underline">Назад към количката</Link>
                </div>
              )}
              {uploadIssue && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  Някои лога са изтекли или не са валидни.
                  <Link to="/cart" className="ml-1 font-semibold underline">
                    Върни се в количката
                  </Link>
                  , за да ги качиш отново.
                </div>
              )}
              {submitError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  {submitError}
                </p>
              )}
              <Button
                className="mt-5 h-12 w-full rounded-xl bg-black text-white hover:bg-neutral-800"
                disabled={!canSubmitOrder}
                onClick={submitOrder}
              >
                {submitting ? "Изпращане…" : "Потвърди поръчката"}
              </Button>
              <div className="mt-4 flex items-start gap-2 text-xs text-neutral-500">
                <ShieldCheck size={16} className="shrink-0" /> Поръчката се
                изпраща за потвърждение. Няма онлайн плащане на тази стъпка.
              </div>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
