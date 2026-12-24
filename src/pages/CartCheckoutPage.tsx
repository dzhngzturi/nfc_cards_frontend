import React from "react";
import { isAxiosError } from "axios";
import {
  createPendingOrder,
  readPendingOrder,
  type PendingOrder,
  type PendingOrderState,
} from "@/features/commerce/orderIdempotency";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Truck, Landmark } from "lucide-react";
import {
  createOrder,
  getPaymentMethods,
  type PaymentMethod,
  type PaymentMethods,
} from "@/api/orders";
import { useProducts } from "@/hooks/useProducts";
import PageLoader from "@/components/PageLoader";
import {
  removePurchasedCartItems,
  getCart,
  type CartItem,
} from "@/features/commerce/cart";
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
import { validateCheckoutContact } from "@/features/commerce/checkoutValidation";
import {
  sameCartSnapshot,
  submitPendingOrder,
} from "@/features/commerce/checkoutSubmission";
import { useAuth } from "@/context/auth";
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

function recoveryState(): { pending: PendingOrderState; error: string } {
  try {
    return { pending: readPendingOrder(), error: "" };
  } catch {
    return {
      pending: null,
      error:
        "Не можем безопасно да прочетем запазената заявка. Свържи се с нас, преди да направиш нова поръчка.",
    };
  }
}

export default function CartCheckoutPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, sessionUnavailable } = useAuth();
  const ownerId = user?.id ?? null;
  const authReady = !authLoading && !sessionUnavailable;
  const [{ pending, error: recoveryError }, setRecovery] =
    React.useState(recoveryState);
  const [confirmedOrderId, setConfirmedOrderId] = React.useState<number | null>(
    null,
  );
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
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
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

  const { errors, valid: validCustomer } = validateCheckoutContact({
    name,
    email,
    phone,
    address,
  });
  const canSubmitOrder =
    authReady &&
    !recoveryError &&
    pending?.kind !== "pending" &&
    allValid &&
    !uploadIssue &&
    !submitting &&
    !paymentLoading &&
    !paymentError &&
    paymentMethod !== null &&
    paymentMethods?.[paymentMethod] === true;

  async function sendAttempt(attempt: PendingOrder, fresh: boolean) {
    const result = await submitPendingOrder(attempt, ownerId, fresh, {
      send: createOrder,
      removePurchased: removePurchasedCartItems,
      statusOf: (error) => {
        if (!isAxiosError(error)) return undefined;
        const status = error.response?.status;
        if (status === 422) {
          const fields: unknown = error.response?.data?.errors;
          if (
            !fields ||
            typeof fields !== "object" ||
            Array.isArray(fields) ||
            !Object.values(fields).some(
              (messages) =>
                Array.isArray(messages) &&
                messages.some(
                  (message: unknown) => typeof message === "string",
                ),
            )
          ) {
            return undefined;
          }
        }
        return status;
      },
      validationMessage: (error) =>
        getApiValidationErrorMessage(
          error,
          "Провери данните за поръчката и опитай отново.",
        ),
    });

    // Finish the storage transaction even if checkout was left, but never
    // redirect the visitor away from the page they subsequently opened.
    if (!mountedRef.current) return;
    if (result.kind === "confirmed") {
      if (result.cleanupPending) {
        setConfirmedOrderId(result.orderId);
        setSubmitError(
          "Поръчката е приета, но не успяхме да приключим локалното запазване или почистване. Можеш да повториш възстановяването със същия ключ.",
        );
      } else {
        navigate(`/order-success/${result.orderId}`, { replace: true });
      }
      return;
    }
    setSubmitError(result.message);
  }

  async function submitOrder() {
    setAttempted(true);
    if (
      submittingRef.current ||
      !canSubmitOrder ||
      !validCustomer ||
      !paymentMethod
    )
      return;

    // The form is a snapshot. Never order or delete different cart contents.
    if (!sameCartSnapshot(getCart(), items)) {
      setSubmitError(
        "Количката е променена. Върни се в нея и отвори поръчката отново.",
      );
      return;
    }
    if (items.some((item) => getTemporaryUploadError(item.customization))) {
      setSubmitError("Върни се в количката и качи невалидните лога отново.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const { attempt, fresh } = createPendingOrder(
        { name, email, phone, address },
        paymentMethod,
        items,
        ownerId,
      );
      setRecovery({ pending: attempt, error: "" });
      await sendAttempt(attempt, fresh);
    } catch {
      if (mountedRef.current)
        setSubmitError(
          "Не успяхме безопасно да запазим заявката. Провери браузъра или се свържи с нас.",
        );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setRecovery(recoveryState());
        setSubmitting(false);
      }
    }
  }

  async function recoverOrder() {
    if (
      submittingRef.current ||
      !authReady ||
      pending?.kind !== "pending" ||
      pending.ownerId !== ownerId
    )
      return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      // Do not revalidate expired uploads, current prices or payment
      // availability here: Laravel checks an existing key before them.
      await sendAttempt(pending, false);
    } catch {
      if (mountedRef.current)
        setSubmitError(
          "Не успяхме да възстановим заявката. Запазваме същия ключ.",
        );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setRecovery(recoveryState());
        setSubmitting(false);
      }
    }
  }

  // Recovery must remain available even if the cart is empty, the product
  // catalogue is down or the original payment option is no longer available.
  if (recoveryError || pending?.kind === "pending") {
    const canRecover =
      !recoveryError &&
      authReady &&
      pending?.kind === "pending" &&
      pending.ownerId === ownerId;
    return (
      <main className="min-h-screen bg-[#f7f7f5] px-4 py-10 text-[#111] sm:px-6">
        <Card className="mx-auto max-w-xl rounded-2xl bg-white p-6">
          <h1 className="text-2xl font-bold">Възстановяване на поръчката</h1>
          {recoveryError ? (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {recoveryError}
            </p>
          ) : !canRecover ? (
            <p role="alert" className="mt-4 text-sm text-red-700">
              Потвърди първоначалната потребителска сесия или се върни в режима
              за гости, ако поръчката е направена като гост.
            </p>
          ) : (
            pending?.kind === "pending" && (
              <>
                <p className="mt-4 text-sm text-neutral-700">
                  Не е приключила предишна заявка. Повторният опит изпраща точно
                  същите данни със същия ключ. Ако поръчката вече е записана,
                  сървърът връща съществуващата поръчка.
                </p>
                <dl className="mt-4 space-y-2 border-y py-4 text-sm">
                  <div>
                    <dt className="font-semibold">Име</dt>
                    <dd className="break-words">
                      {pending.payload.customer_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Имейл</dt>
                    <dd className="break-words">
                      {pending.payload.customer_email}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Телефон</dt>
                    <dd>{pending.payload.customer_phone}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Адрес</dt>
                    <dd className="break-words">
                      {pending.payload.shipping_address}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Артикули</dt>
                    <dd>
                      {pending.cart.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      )}{" "}
                      бр.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Плащане</dt>
                    <dd>
                      {
                        paymentOptions.find(
                          (option) =>
                            option.value === pending.payload.payment_method,
                        )?.label
                      }
                    </dd>
                  </div>
                </dl>
                <Button
                  className="mt-4 w-full bg-black text-white"
                  disabled={submitting}
                  onClick={recoverOrder}
                >
                  {submitting ? "Изпращане…" : "Възстанови поръчката"}
                </Button>
              </>
            )
          )}
          {submitError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {submitError}
            </p>
          )}
          {confirmedOrderId !== null && canRecover && (
            <Link
              className="mt-4 block text-sm font-semibold underline"
              to={`/order-success/${confirmedOrderId}`}
            >
              Виж поръчка №{confirmedOrderId}
            </Link>
          )}
          <Link className="mt-4 block text-sm underline" to="/cart">
            Към количката
          </Link>
        </Card>
      </main>
    );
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
        {pending?.kind === "legacy" && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
          >
            Има незавършена заявка от предишна версия. Въведи точно
            първоначалните данни и не променяй артикулите. Ще използваме същия
            ключ, без да създаваме нов.
          </p>
        )}
        {sessionUnavailable && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Не можем да проверим потребителската сесия. Презареди страницата,
            преди да поръчаш.
          </p>
        )}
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
                      <p className="mt-1 text-xs text-red-600">{issue}</p>
                    )}
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-bold">
                <span>Общо</span>
                <span>
                  {allValid && total !== null ? formatEURFromCents(total) : "—"}
                </span>
              </div>
              <p className="mt-2 text-xs text-neutral-500">
                Окончателната цена се потвърждава от сървъра. Доставката се
                уточнява при потвърждение.
              </p>
              {!loadError && items.length > 0 && pricingError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  {pricingError}{" "}
                  <Link to="/cart" className="font-semibold underline">
                    Назад към количката
                  </Link>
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
