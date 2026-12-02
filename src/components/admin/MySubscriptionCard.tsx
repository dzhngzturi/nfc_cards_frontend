import { useEffect, useState } from "react";
import { CalendarClock, RefreshCw, Info, AlertCircle } from "lucide-react";

import { getMySubscription, type MySubscription } from "../../api/subscription";

import { PLAN_LABELS } from "../../utils/subscription";
import { formatDate } from "../../utils/formatDate";
import SubscriptionBadge from "../ui/SubscriptionBadge";

function getRemainingPercentage(subscription: MySubscription): number {
  if (
    !subscription.is_active ||
    !subscription.starts_at ||
    !subscription.ends_at
  ) {
    return 0;
  }

  const start = new Date(subscription.starts_at).getTime();
  const end = new Date(subscription.ends_at).getTime();

  const total = end - start;
  const remaining = end - Date.now();

  if (!Number.isFinite(total) || total <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round((remaining / total) * 100)));
}

export default function MySubscriptionCard() {
  const [subscription, setSubscription] = useState<MySubscription | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshSubscription = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((v) => v + 1);
  };

  useEffect(() => {
    const controller = new AbortController();

    getMySubscription(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setSubscription(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Грешка при зареждане на абонамента.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [refreshKey]);

  const percentage = subscription ? getRemainingPercentage(subscription) : 0;

  return (
    <section
      aria-label="Моят абонамент"
      className="mt-8 rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800">
            <CalendarClock size={22} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-zinc-950">Моят абонамент</h2>

            <p className="text-xs text-zinc-500">Дигитална визитка TURITECH</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!loading && !error && subscription && (
            <SubscriptionBadge status={subscription.status} />
          )}

          <button
            type="button"
            aria-label="Обнови абонамента"
            title="Обнови абонамента"
            disabled={loading}
            onClick={refreshSubscription}
            className="rounded-xl border border-zinc-200 bg-white p-2.5 text-zinc-600 transition hover:border-zinc-400 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {loading && (
        <div
          role="status"
          className="mt-5 rounded-2xl bg-zinc-50 p-6 text-center text-sm text-zinc-500"
        >
          Зареждане на абонамента…
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </span>

          <button
            type="button"
            onClick={refreshSubscription}
            className="font-semibold underline"
          >
            Опитай отново
          </button>
        </div>
      )}

      {!loading && !error && subscription && (
        <>
          {subscription.status === "not_activated" ? (
            <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-center">
              <CalendarClock size={30} className="mx-auto mb-3 text-zinc-400" />

              <h3 className="font-semibold text-zinc-900">
                Все още нямаш активиран абонамент
              </h3>

              <p className="mt-2 text-sm text-zinc-500">
                Абонаментът ще бъде активиран от TURITECH.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-xs text-zinc-500">Текущ план</p>

                  <p className="mt-2 text-sm font-semibold text-zinc-950">
                    {subscription.plan ? PLAN_LABELS[subscription.plan] : "—"}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-xs text-zinc-500">Начало на периода</p>

                  <p className="mt-2 text-sm font-semibold text-zinc-950">
                    {formatDate(subscription.starts_at)}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-xs text-zinc-500">Валиден до</p>

                  <p className="mt-2 text-sm font-semibold text-zinc-950">
                    {formatDate(subscription.ends_at)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-zinc-600">Оставащо време</span>

                  <strong className="text-lg text-zinc-950">
                    {subscription.days_remaining}{" "}
                    {subscription.days_remaining === 1 ? "ден" : "дни"}
                  </strong>
                </div>

                <div
                  role="progressbar"
                  aria-label="Оставащо време от периода"
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-200"
                >
                  <div
                    className="h-full rounded-full bg-zinc-900 transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              {subscription.status === "expired" && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={18} className="shrink-0" />

                  <p>
                    Абонаментът ти е изтекъл. Достъпът до публичната дигитална
                    визитка е ограничен до неговото подновяване.
                  </p>
                </div>
              )}

              {subscription.is_active && subscription.days_remaining <= 30 && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <AlertCircle size={18} className="shrink-0" />

                  <p>
                    Абонаментът ти изтича скоро. Свържи се с TURITECH за
                    подновяване.
                  </p>
                </div>
              )}
            </>
          )}

          <div className="mt-5 flex items-start gap-2 border-t border-zinc-100 pt-4 text-xs leading-5 text-zinc-500">
            <Info size={16} className="shrink-0" />

            <p>
              За информация и подновяване на абонамента се свържи с TURITECH.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
