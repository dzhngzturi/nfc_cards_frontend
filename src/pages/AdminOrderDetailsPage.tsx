import { authSession } from "../api/client";
import { resolveAssetUrl } from "@/utils/assetUrl";
import { useInitialLoad } from "../hooks/useInitialLoad";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useConfirmation } from "@/hooks/useConfirmation";
import { formatPrice as money } from "../utils/formatPrice";
import { formatFullDateTime as date } from "../utils/formatDate";
import { getApiErrorMessage } from "../api/errors";
import { adminActions, hasPermission, useAuth } from "../context/auth";
import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  Package,
  Mail,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdminOrder,
  getOrderStatusBlockReason,
  getOrderPaymentBlockReason,
  confirmAdminOrderManually,
  resendAdminOrderConfirmation,
  updateAdminOrderStatus,
  markAdminOrderAsPaid,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
  type AdminOrder,
  type AdminOrderItem,
  type OrderStatus,
} from "../api/adminOrders";

function paymentMethodLabel(provider?: string | null): string {
  switch (provider) {
    case "cash_on_delivery":
      return "Наложен платеж";
    case "bank_transfer":
      return "Банков превод";
    default:
      return "Не е посочен";
  }
}

function customization(item: AdminOrderItem): Record<string, unknown> {
  const raw = item.customization;
  if (!raw) return {};
  if (typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw !== "string") return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : { Персонализация: raw };
  } catch {
    return { Персонализация: raw };
  }
}

const labels: Record<string, string> = {
  personName: "Име върху визитката",
  companyName: "Име на фирмата",
  fontSizeName: "Размер на шрифта за името",
  fontSizeCompany: "Размер на шрифта за фирмата",
  fontColor: "Цвят на текста",
  name: "Име",
  fullName: "Име",
  company: "Фирма",
  font: "Шрифт",
  businessName: "Име на бизнес",
  business_name: "Име на бизнес",
  destinationUrl: "Линк",
  destination_url: "Линк",
  backLogoPath: "Път към логото",
  backLogoUrl: "Лого (URL)",
  logo_path: "Път към логото",
  logo_url: "Лого (URL)",
};

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(resolveAssetUrl(value), window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function CustomizationView({ item }: { item: AdminOrderItem }) {
  const data = customization(item);
  const entries = Object.entries(data);
  const logos = [data.backLogoUrl, data.logo_url]
    .map(safeImageUrl)
    .filter((url): url is string => Boolean(url));

  if (!entries.length)
    return <p className="text-sm text-[#999]">Няма персонализация.</p>;

  return (
    <div className="space-y-3">
      <dl className="grid gap-3 sm:grid-cols-2">
        {entries.map(([key, value]) => {
          if (key === "backLogoUrl" || key === "logo_url") return null;
          const rendered =
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
              ? String(value)
              : JSON.stringify(value);
          return (
            <div key={key} className="min-w-0 rounded-xl bg-[#f7f7f5] p-3">
              <dt className="mb-1 text-xs text-[#888]">{labels[key] ?? key}</dt>
              <dd className="break-words text-sm font-medium">
                {rendered || "—"}
              </dd>
            </div>
          );
        })}
      </dl>
      {logos.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {[...new Set(logos)].map((url) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full max-w-sm rounded-xl border border-[#e9e9e6] bg-white p-3 transition-colors hover:bg-[#f7f7f5]"
            >
              <img
                src={url}
                alt="Качено лого"
                className="h-48 w-full object-contain sm:h-56"
              />
              <span className="mt-2 block text-center text-xs underline">
                Отвори логото
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminOrderDetailsPage() {
  const { user } = useAuth();
  const canConfirmPayment = hasPermission(user, ...adminActions.confirmPayment);
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const confirmation = useConfirmation();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const requestKey = JSON.stringify([String(orderId), revision]);
  const valid = Number.isSafeInteger(orderId) && orderId > 0;
  const loading = valid && settledKey !== requestKey;
  const request = useCallback(
    async (signal: AbortSignal) => {
      if (!valid) return;
      try {
        const result = await getAdminOrder(orderId);
        if (signal.aborted) return;
        setOrder(result);
        setFailed(false);
      } catch (error) {
        if (signal.aborted) return;
        setFailed(true);
        toast.error(getApiErrorMessage(error, "Възникна грешка при заявката."));
      } finally {
        if (!signal.aborted) setSettledKey(requestKey);
      }
    },
    [orderId, requestKey, valid],
  );

  useInitialLoad(request);

  const load = () => setRevision((value) => value + 1);

  async function changeStatus(next: OrderStatus, confirmed = false) {
    if (!order || busy) return;
    const blockReason = getOrderStatusBlockReason(order, next);

    if (blockReason) {
      toast.error(blockReason);
      return;
    }
    if (!confirmed) {
      confirmation.request(
        `Промяна на статус на поръчка #${order.id} на „${ORDER_STATUS_LABELS[next]}“?`,
        () => changeStatus(next, true),
      );
      return;
    }
    setBusy(true);
    try {
      await updateAdminOrderStatus(order.id, next);
      setOrder(await getAdminOrder(order.id));
      toast.success("Статусът е обновен.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Възникна грешка при заявката."));
    } finally {
      setBusy(false);
    }
  }
  async function confirmManually(confirmed = false) {
    if (!order || order.status !== "pending" || busy) {
      return;
    }

    if (!confirmed) {
      confirmation.request(
        `Сигурен ли си, че искаш ръчно да потвърдиш поръчка #${order.id}?`,
        () => confirmManually(true),
      );
      return;
    }
    setBusy(true);

    try {
      await confirmAdminOrderManually(order.id);
      setOrder(await getAdminOrder(order.id));
      toast.success("Поръчката е потвърдена ръчно.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Възникна грешка при заявката."));
    } finally {
      setBusy(false);
    }
  }

  async function markPaid(confirmed = false) {
    const currentUser = authSession.getSnapshot().user;
    if (currentUser?.id !== user?.id || !hasPermission(currentUser, ...adminActions.confirmPayment)) {
      if (confirmed) toast.error("Нямаш право да потвърждаваш плащания.");
      return;
    }
    if (!order || busy) return;

    const blockReason = getOrderPaymentBlockReason(order);

    if (blockReason) {
      toast.error(blockReason);
      return;
    }

    if (!confirmed) {
      confirmation.request(
        `Потвърждаваш ли, че реално е получено плащане от ${money(order.total_cents, typeof order.currency === "string" ? order.currency : "EUR")} по поръчка #${order.id}?`,
        () => markPaid(true),
      );
      return;
    }
    setBusy(true);
    try {
      await markAdminOrderAsPaid(order.id);
      setOrder(await getAdminOrder(order.id));
      toast.success("Плащането е отбелязано успешно.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Възникна грешка при заявката."));
    } finally {
      setBusy(false);
    }
  }

  async function resend(confirmed = false) {
    if (!order || busy) return;
    if (!confirmed) {
      confirmation.request("Да изпратим отново имейл за потвърждение?", () =>
        resend(true),
      );
      return;
    }
    setBusy(true);
    try {
      await resendAdminOrderConfirmation(order.id);
      toast.success("Имейлът е добавен в опашката за изпращане.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Възникна грешка при заявката."));
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return (
      <div className="flex items-center gap-2 p-10 text-sm text-[#777]">
        <Loader2 className="animate-spin" size={18} /> Зареждане на поръчката...
      </div>
    );
  if (!valid || failed || !order)
    return (
      <div className="space-y-4">
        <p>Поръчката не може да бъде заредена.</p>
        <button
          onClick={() => void load()}
          className="rounded-xl border px-4 py-2"
        >
          Опитай отново
        </button>
      </div>
    );

  const currency = typeof order.currency === "string" ? order.currency : "EUR";
  const paymentDetails = order as AdminOrder & {
    paid_at?: string | null;
    payment_recorded_by_admin?: { id?: number; name?: string } | null;
  };

  const allowed = ORDER_STATUS_TRANSITIONS[order.status] ?? [];
  const paymentBlockReason = getOrderPaymentBlockReason(order);
  const canResend =
    !order.email_confirmed_at &&
    !["cancelled", "completed"].includes(order.status);

  return (
    <div className="space-y-6">
      <ConfirmModal {...confirmation.modalProps} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard/admin/orders"
            className="mb-4 inline-flex items-center gap-2 text-sm text-[#777] hover:text-[#111]"
          >
            <ArrowLeft size={16} /> Всички поръчки
          </Link>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Поръчка #{order.id}
          </h1>
          <p className="mt-2 text-sm text-[#777]">
            Създадена на {date(order.created_at)}
          </p>
        </div>
        <button
          onClick={() => void load()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl border border-[#ddd] bg-white px-4 py-3 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw size={16} /> Обнови
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl border border-[#e9e9e6] bg-white p-5 lg:col-span-2">
          <h2 className="text-lg font-bold">Продукти и персонализации</h2>
          {(order.items ?? []).map((item) => (
            <div
              key={item.id}
              className="space-y-4 border-t border-[#eee] pt-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5f5f3] p-3">
                    <Package size={22} />
                  </div>
                  <div>
                    <h3 className="font-semibold">
                      {String(
                        item.product_name ??
                          `Продукт #${item.product_id ?? "—"}`,
                      )}
                    </h3>
                    <p className="text-sm text-[#777]">
                      {item.variant_name ? `${item.variant_name} · ` : ""}
                      Количество: {item.quantity}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {money(
                      typeof item.line_total_cents === "number"
                        ? item.line_total_cents
                        : item.quantity * item.unit_price_cents,
                      currency,
                    )}
                  </p>
                  <p className="text-xs text-[#888]">
                    {money(item.unit_price_cents, currency)} / бр.
                  </p>
                </div>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold">Персонализация</h4>
                <CustomizationView item={item} />
              </div>
            </div>
          ))}
          {(!order.items || order.items.length === 0) && (
            <p className="text-sm text-[#777]">Няма артикули.</p>
          )}
          <div className="space-y-2 border-t border-[#eee] pt-4 text-sm">
            <div className="flex justify-between">
              <span>Междинна сума</span>
              <span>
                {money(order.subtotal_cents as number | undefined, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Доставка</span>
              <span>
                {money(order.shipping_cents as number | undefined, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Отстъпка</span>
              <span>
                −{money(order.discount_cents as number | undefined, currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#eee] pt-3 text-base font-bold">
              <span>Общо</span>
              <span>{money(order.total_cents, currency)}</span>
            </div>
          </div>
        </section>

        <div className="space-y-5">
          <section className="space-y-3 rounded-2xl border border-[#e9e9e6] bg-white p-5">
            <h2 className="font-bold">Клиент</h2>
            <p className="text-sm font-semibold">{order.customer_name}</p>
            <p className="break-all text-sm text-[#666]">
              {order.customer_email}
            </p>
            <p className="text-sm text-[#666]">
              {order.customer_phone || "Няма телефон"}
            </p>
            <h3 className="pt-2 text-sm font-semibold">Адрес за доставка</h3>
            <p className="whitespace-pre-wrap text-sm text-[#666]">
              {typeof order.shipping_address === "string" &&
              order.shipping_address
                ? order.shipping_address
                : "Няма посочен адрес"}
            </p>
          </section>
          <section className="space-y-4 rounded-2xl border border-[#e9e9e6] bg-white p-5">
            <h2 className="font-bold">Статус на поръчката</h2>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#777]">Текущ статус</p>
              <p className="inline-flex rounded-full bg-[#f3f3f1] px-3 py-1.5 text-xs font-bold">
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </p>
            </div>
            {Boolean(order.admin_confirmed_at) && (
              <div className="space-y-2 border-t border-[#eee] pt-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <ShieldCheck size={18} className="text-green-600" />
                  Ръчно потвърдена поръчка
                </div>
                <p className="text-sm text-[#666]">
                  Потвърдена на:{" "}
                  {date(order.admin_confirmed_at as string | null)}
                </p>
                <p className="text-sm text-[#666]">
                  Потвърдена от:{" "}
                  {(
                    order.confirmed_by_admin as
                      | { id?: number; name?: string }
                      | undefined
                  )?.name ?? "Неизвестен администратор"}
                </p>
              </div>
            )}
            <p className="text-sm text-[#666]">
              Плащане:{" "}
              {order.payment_status === "paid"
                ? "Платена"
                : order.payment_status === "unpaid"
                  ? "Неплатена"
                  : (order.payment_status ?? "—")}
            </p>
            {order.status === "pending" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmManually()}
                className="w-full rounded-xl bg-[#111] px-4 py-3 text-sm font-semibold text-white hover:bg-[#333] disabled:opacity-50"
              >
                Потвърди ръчно
              </button>
            )}
            {allowed.length ? (
              <div className="flex flex-wrap gap-2">
                {allowed.map((next) => {
                  const blockReason = getOrderStatusBlockReason(order, next);
                  const disabled = busy || blockReason !== null;
                  return (
                    <button
                      key={next}
                      type="button"
                      disabled={disabled}
                      title={blockReason ?? undefined}
                      onClick={() => void changeStatus(next)}
                      className="rounded-xl border border-[#ddd] px-3 py-2 text-sm font-semibold hover:bg-[#f5f5f3] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {ORDER_STATUS_LABELS[next]}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#999]">
                {order.status === "completed" || order.status === "cancelled"
                  ? "Поръчката е в краен статус."
                  : "Няма разрешени следващи статуси."}
              </p>
            )}
          </section>
          <section className="space-y-3 rounded-2xl border border-[#e9e9e6] bg-white p-5">
            <div className="flex items-center gap-2">
              <Wallet size={18} />
              <h2 className="font-bold">Плащане по поръчката</h2>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#666]">Сума</span>
              <strong>{money(order.total_cents, currency)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#666]">Начин на плащане</span>
              <strong>
                {paymentMethodLabel(
                  (order as AdminOrder & { payment_provider?: string | null })
                    .payment_provider,
                )}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#666]">Статус</span>
              <span className="rounded-full bg-[#f3f3f1] px-3 py-1.5 text-xs font-bold">
                {order.payment_status === "paid"
                  ? "Платена"
                  : order.payment_status === "unpaid"
                    ? "Неплатена"
                    : (order.payment_status ?? "—")}
              </span>
            </div>
            {order.payment_status === "paid" && (
              <div className="space-y-2 border-t border-[#eee] pt-3 text-sm text-[#666]">
                <p>Платена на: {date(paymentDetails.paid_at)}</p>
                <p>
                  Отбелязана от:{" "}
                  {paymentDetails.payment_recorded_by_admin?.name ?? "—"}
                </p>
              </div>
            )}
            {canConfirmPayment &&
              order.payment_status === "unpaid" &&
              order.status !== "cancelled" && (
                <>
                  <p className="text-xs text-[#777]">
                    Използвай бутона само след като действително си получил
                    плащането.
                  </p>
                  {paymentBlockReason && (
                    <p className="text-xs text-[#777]">{paymentBlockReason}</p>
                  )}
                  <button
                    type="button"
                    disabled={busy || paymentBlockReason !== null}
                    title={paymentBlockReason ?? undefined}
                    onClick={() => void markPaid()}
                    className="w-full rounded-xl bg-[#111] px-4 py-3 text-sm font-semibold text-white hover:bg-[#333] disabled:opacity-50"
                  >
                    {busy ? "Моля, изчакай..." : "Отбележи като платена"}
                  </button>
                </>
              )}
            {order.payment_status === "unpaid" &&
              order.status === "cancelled" && (
                <p className="text-xs text-[#999]">
                  Отказана поръчка не може да бъде отбелязана като платена.
                </p>
              )}
          </section>
          <section className="space-y-3 rounded-2xl border border-[#e9e9e6] bg-white p-5">
            <div className="flex items-center gap-2">
              <Mail size={17} />
              <h2 className="font-bold">Потвърждение по имейл</h2>
            </div>
            <p className="text-sm text-[#666]">
              {order.email_confirmed_at
                ? `Потвърден на ${date(order.email_confirmed_at)}`
                : "Все още не е потвърден"}
            </p>
            {canResend && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void resend()}
                className="w-full rounded-xl bg-[#111] px-4 py-3 text-sm font-semibold text-white hover:bg-[#333] disabled:opacity-50"
              >
                Изпрати отново имейл
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
