// src/pages/CartPage.tsx
import React from "react";
import { getOperationErrorMessage } from "@/api/errors";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import PageLoader from "@/components/PageLoader";
import {
  getCart,
  removeFromCart,
  updateCartQuantity,
  type CartItem,
} from "@/features/commerce/cart";
import { formatEURFromCents } from "@/utils/formatPrice";
import {
  resolveCartRows,
  summarizeCartPricing,
  calculateCartQuantity,
} from "@/features/commerce/cartPricing";

import {
  getTemporaryUploadError,
  hasTemporaryUploadIssue,
} from "@/features/commerce/temporaryUploads";
import { MAX_QUANTITY } from "@/features/commerce/validation";
import { readPendingOrder } from "@/features/commerce/orderIdempotency";
import { replaceCartLogo } from "@/features/commerce/replaceCartLogo";

export default function CartPage() {
  const navigate = useNavigate();
  const [hasPendingOrder] = React.useState(() => {
    try {
      return readPendingOrder() !== null;
    } catch {
      return true;
    }
  });

  const [items, setItems] = React.useState<CartItem[]>(() => getCart());

  const { products, loading, error: productsError } = useProducts();

  const [actionError, setActionError] = React.useState("");
  const [uploadingId, setUploadingId] = React.useState<string | null>(null);
  const uploadingRef = React.useRef(false);
  const [now, setNow] = React.useState(Date.now);

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const error = productsError
    ? "Не успяхме да заредим актуалните цени. Опитай отново по-късно."
    : actionError;

  React.useEffect(() => {
    const refresh = () => setItems(getCart());
    window.addEventListener("turitech:cart-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("turitech:cart-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const rows = resolveCartRows(items, products);

  const { total, error: pricingError } = summarizeCartPricing(rows);
  const allValid = !loading && !error && total !== null;

  const hasUploadIssues = items.some((item) =>
    hasTemporaryUploadIssue(item.customization, now),
  );

  async function replaceLogo(id: string, file: File) {
    if (uploadingRef.current) return;

    uploadingRef.current = true;
    setUploadingId(id);
    setActionError("");

    try {
      await replaceCartLogo(id, file);
      setNow(Date.now());
    } catch (e) {
      setActionError(
        getOperationErrorMessage(e, "Неуспешно качване на лого."),
      );
    } finally {
      uploadingRef.current = false;
      setUploadingId(null);
    }
  }

  const totalQuantity = calculateCartQuantity(items);

  function changeQuantity(item: CartItem, next: number) {
    try {
      updateCartQuantity(item.cart_item_id, next);
      setActionError("");
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Неуспешна промяна на количеството.",
      );
    }
  }

  function remove(id: string) {
    try {
      removeFromCart(id);
      setActionError("");
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Неуспешно премахване на продукта.",
      );
    }
  }
  if (items.length > 0 && loading && !hasPendingOrder) {
    return <PageLoader />;
  }
  return (
    <main className="min-h-screen bg-[#f7f7f5] px-4 py-10 text-[#111] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-black"
        >
          <ArrowLeft size={16} /> Продължи пазаруването
        </Link>
        <div className="mt-7 flex items-center gap-3">
          <ShoppingBag size={28} />
          <h1 className="text-3xl font-bold">Моята количка</h1>
        </div>
        <p className="mt-2 text-neutral-600">
          Всеки артикул запазва собствената си персонализация.
        </p>

        {hasPendingOrder && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Има незавършена заявка за поръчка.
            <Link to="/checkout" className="ml-1 font-semibold underline">Възстанови поръчката</Link>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
          >
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <section className="mt-8 rounded-2xl border bg-white p-10 text-center">
            <ShoppingBag className="mx-auto text-neutral-400" size={42} />
            <h2 className="mt-4 text-xl font-semibold">Количката е празна</h2>
            <p className="mt-2 text-neutral-500">
              Избери продукт и го добави след персонализацията.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex rounded-xl bg-black px-5 py-3 font-medium text-white"
            >
              Разгледай продуктите
            </Link>
          </section>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
            <section className="space-y-3">
              {rows.map(({ item, product, variant, unitPrice, lineTotal, issue }) => (
                <article
                  key={item.cart_item_id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <Link
                        to={`/product/${item.product_slug}`}
                        className="text-lg font-semibold hover:underline"
                      >
                        {product?.name ?? item.product_slug}
                      </Link>
                      {variant && (
                        <p className="mt-1 text-sm text-neutral-500">
                          Вариант: {variant.name}
                        </p>
                      )}
                      {item.customization.type === "nfc_card" && (
                        <p className="mt-1 text-sm text-neutral-600">
                          Име: {item.customization.data.full_name} · Фирма:{" "}
                          {item.customization.data.company}
                        </p>
                      )}
                      {item.customization.type === "review" && (
                        <p className="mt-1 text-sm text-neutral-600">
                          Бизнес: {item.customization.data.business_name}
                        </p>
                      )}
                      <p className="mt-2 font-medium">
                        {unitPrice === null
                          ? "Цената не е налична"
                          : `${formatEURFromCents(unitPrice)} / бр.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.cart_item_id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-neutral-500 hover:bg-red-50 hover:text-red-700"
                      aria-label="Премахни продукта"
                    >
                      <Trash2 size={17} /> Премахни
                    </button>
                  </div>
                  {issue && !productsError && (
                    <p role="alert" className="mt-4 text-sm text-red-700">{issue}</p>
                  )}
                  {hasTemporaryUploadIssue(item.customization, now) && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                      <p role="alert">
                        {getTemporaryUploadError(item.customization, now)}
                      </p>
                      <label className="mt-2 block font-medium">
                        {uploadingId === item.cart_item_id
                          ? "Качване…"
                          : "Качи логото отново"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploadingId !== null}
                          className="mt-2 block w-full text-sm"
                          onChange={(e) => {
                            const file = e.currentTarget.files?.[0];
                            e.currentTarget.value = "";
                            if (file) void replaceLogo(item.cart_item_id, file);
                          }}
                        />
                      </label>
                    </div>
                  )}
                  <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => changeQuantity(item, item.quantity - 1)}
                        className="rounded-lg border p-2 disabled:opacity-30"
                        aria-label="Намали количество"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="min-w-5 text-center font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= MAX_QUANTITY}
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                        className="rounded-lg border p-2 disabled:opacity-30"
                        aria-label="Увеличи количество"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <strong>
                      {lineTotal === null ? "—" : formatEURFromCents(lineTotal)}
                    </strong>
                  </div>
                </article>
              ))}
            </section>
            <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="text-xl font-semibold">Обобщение</h2>
              <div className="mt-5 flex justify-between text-neutral-600">
                <span>Артикули</span>
                <span>{totalQuantity}</span>
              </div>
              <div className="mt-4 flex justify-between border-t pt-4 text-lg font-bold">
                <span>Общо</span>
                <span>{allValid && total !== null ? formatEURFromCents(total) : "—"}</span>
              </div>
              <p className="mt-3 text-xs text-neutral-500">
                Окончателната цена се потвърждава от сървъра при поръчка.
              </p>
              {!productsError && pricingError && (
                <p role="alert" className="mt-3 text-sm text-red-700">{pricingError}</p>
              )}
              <button
                type="button"
                disabled={
                  !allValid ||
                  items.length === 0 ||
                  hasUploadIssues ||
                  uploadingId !== null
                }
                onClick={() => {
                  const latestItems = getCart();
                  if (
                    uploadingRef.current ||
                    latestItems.some((item) =>
                      hasTemporaryUploadIssue(item.customization),
                    )
                  ) {
                    setItems(latestItems);
                    setNow(Date.now());
                    return;
                  }
                  const latest = summarizeCartPricing(
                    resolveCartRows(latestItems, products),
                  );
                  if (latest.error) {
                    setItems(latestItems);
                    return;
                  }
                  navigate("/checkout");
                }}
                className="mt-5 w-full rounded-xl bg-black px-4 py-3 font-semibold text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
              >
                Към поръчката
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
