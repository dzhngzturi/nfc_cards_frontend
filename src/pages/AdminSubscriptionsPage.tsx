import { useInitialLoad } from "../hooks/useInitialLoad";
import AdminTableState from "../components/admin/AdminTableState";
import { AdminPaginationButton } from "../components/admin/AdminListControls";
import { usePaginatedSearch } from "../hooks/usePaginatedSearch";
import { adminActions, hasPermission, useAuth } from "../context/auth";
import SimpleSelect from "../components/SimpleSelect";
import React, { useCallback, useEffect, useRef, useState } from "react";

import toast from "react-hot-toast";

import { getApiErrorMessage as errorMessage } from "../api/errors";
import { activateAdminCardSubscription } from "../api/adminCards";
import {
  getAdminSubscriptions,
  getRenewalPreview,
  renewAdminSubscription,
  type AdminSubscriptionFilter as Filter,
  type AdminSubscriptionStatistics as Statistics,
  type AdminSubscriptionProfile as Profile,
  type RenewalPreview,
  type RenewalMonths,
  type RenewalPaymentMethod,
} from "../api/adminSubscriptions";
import type { SubscriptionPlan } from "../api/subscription";
import { PLAN_LABELS } from "../utils/subscription";
import { formatDate } from "../utils/formatDate";
import SubscriptionBadge from "../components/ui/SubscriptionBadge";
import ConfirmModal from "../components/ui/ConfirmModal";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

import {
  AdminStatCards,
  AdminStatusFilters,
} from "../components/admin/AdminListControls";

const generateUUID = (): string => {
  const bytes = new Uint8Array(16);

  crypto.getRandomValues(bytes);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;

  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));

  return [
    hex.slice(0, 4).join(""),

    hex.slice(4, 6).join(""),

    hex.slice(6, 8).join(""),

    hex.slice(8, 10).join(""),

    hex.slice(10, 16).join(""),
  ].join("-");
};

const AdminSubscriptionsPage: React.FC = () => {
  const { user } = useAuth();
  const canActivate = hasPermission(user, ...adminActions.editCards);
  const canRenew = hasPermission(user, ...adminActions.renewSubscription);
  const [profiles, setProfiles] = useState<Profile[]>([]);

  const { search, setSearch, query: debouncedSearch, page, setPage } = usePaginatedSearch();

  const [lastPage, setLastPage] = useState(1);

  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [activation, setActivation] = useState<Profile | null>(null);
  const [activating, setActivating] = useState(false);
  const [selected, setSelected] = useState<Profile | null>(null);

  const [preview, setPreview] = useState<RenewalPreview | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [months, setMonths] = useState<RenewalMonths>(12);

  const [paymentMethod, setPaymentMethod] =
    useState<RenewalPaymentMethod>("cash");

  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  const [renewing, setRenewing] = useState(false);

  const [showHistory, setShowHistory] = useState<number | null>(null);

  const pendingKey = useRef<string | null>(null);

  const submitting = useRef(false);

  const requestVersion = useRef(0);

  // GET: зареждане на абонаментите

  const loadProfiles = useCallback(async (signal?: AbortSignal) => {
    const version = ++requestVersion.current;

    setLoading(true);

    setError("");

    try {
      const result = await getAdminSubscriptions(page, filter, debouncedSearch);

      if (signal?.aborted || version !== requestVersion.current) return;

      setProfiles(result.data || []);

      setLastPage(result.last_page || 1);

      setStatistics(result.statistics ?? null);
    } catch (err) {
      if (signal?.aborted || version !== requestVersion.current) return;

      setError(errorMessage(err, "Възникна грешка при зареждането."));
    } finally {
      if (!signal?.aborted && version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [page, debouncedSearch, filter]);

  useInitialLoad(loadProfiles);

  const selectedId = canRenew ? selected?.id : undefined;
  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    getRenewalPreview(selectedId, months, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPreview(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreviewError(true);
      });
    return () => controller.abort();
  }, [selectedId, months]);

  const openRenew = (profile: Profile) => {
    if (!canRenew) return;
    setPreview(null);
    setPreviewError(false);
    setSelected(profile);

    setMonths(12);

    setPaymentMethod("cash");

    setPaymentConfirmed(false);

    pendingKey.current = generateUUID();
  };

  const closeRenew = () => {
    if (renewing) return;

    setSelected(null);

    pendingKey.current = null;
  };

  const changeMonths = (value: RenewalMonths) => {
    if (value === months) return;
    setPreview(null);
    setPreviewError(false);
    setPaymentConfirmed(false);
    setMonths(value);

    pendingKey.current = generateUUID();
  };

  // POST: подновяване на абонамент

  const renewSubscription = async () => {
    if (
      !canRenew ||
      !selected ||
      submitting.current ||
      !paymentConfirmed ||
      !preview
    )
      return;

    submitting.current = true;

    setRenewing(true);

    const key = pendingKey.current || generateUUID();

    pendingKey.current = key;

    try {
      await renewAdminSubscription(selected.id, {
        months,
        idempotency_key: key,
        payment_method: paymentMethod,
        payment_confirmed: true,
      });

      toast.success("Абонаментът е подновен успешно.");

      setSelected(null);

      setPaymentConfirmed(false);

      pendingKey.current = null;

      await loadProfiles();
    } catch (err) {
      toast.error(errorMessage(err, "Възникна грешка при подновяването."));
    } finally {
      submitting.current = false;

      setRenewing(false);
    }
  };

  const activateSubscription = async () => {
    if (
      !canActivate ||
      !activation?.can_activate_included_year ||
      !activation.activation_card_id ||
      submitting.current
    )
      return;
    submitting.current = true;
    setActivating(true);
    try {
      await activateAdminCardSubscription(activation.activation_card_id);
      toast.success("Абонаментът е активиран успешно.");
      setActivation(null);
      await loadProfiles();
    } catch (err) {
      toast.error(errorMessage(err, "Грешка при активиране на абонамента."));
    } finally {
      submitting.current = false;
      setActivating(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#f7f7f5] px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-7xl text-zinc-900">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Управление на абонаменти
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            TURITECH — абонаменти за дигитални визитки.
          </p>
        </div>

        <AdminStatCards
          items={[
            { label: "Общо профили", value: statistics?.total },
            { label: "Активни", value: statistics?.active, tone: "success" },
            { label: "Изтекли", value: statistics?.expired, tone: "danger" },
            { label: "Неактивирани", value: statistics?.not_activated },
          ]}
        />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4">
          <AdminStatusFilters<Filter>
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "Всички", count: statistics?.total },
              { value: "active", label: "Активни", count: statistics?.active },
              {
                value: "expired",
                label: "Изтекли",
                count: statistics?.expired,
              },
              {
                value: "not_activated",
                label: "Неактивирани",
                count: statistics?.not_activated,
              },
              {
                value: "inactive",
                label: "Неактивни",
                count: statistics?.inactive,
              },
              {
                value: "not_started",
                label: "Предстоящи",
                count: statistics?.not_started,
              },
            ]}
          />
          <div className="w-full sm:max-w-sm">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Търси по име, фирма или имейл..."
              className="w-full rounded-xl border border-zinc-200 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-zinc-500"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Клиент</th>

                  <th className="px-5 py-4 font-semibold">Статус</th>

                  <th className="px-5 py-4 font-semibold">Оставащи дни</th>

                  <th className="px-5 py-4 font-semibold">Валиден до</th>

                  <th className="px-5 py-4 text-right font-semibold">
                    Действия
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-100">
                {loading ? (
                  <AdminTableState colSpan={5}>
                      Зареждане на абонаментите...
                    </AdminTableState>
                ) : error ? (
                  <AdminTableState colSpan={5} className="px-5 py-12 text-center text-red-600">
                      {error}

                      <button
                        type="button"
                        onClick={() => void loadProfiles()}
                        className="ml-3 font-semibold underline"
                      >
                        Опитай отново
                      </button>
                    </AdminTableState>
                ) : profiles.length === 0 ? (
                  <AdminTableState colSpan={5}>
                      Няма намерени клиентски профили.
                    </AdminTableState>
                ) : (
                  profiles.map((profile) => {
                    const historyOpen = showHistory === profile.id;

                    return (
                      <React.Fragment key={profile.id}>
                        <tr className="hover:bg-zinc-50/70">
                          <td className="px-5 py-4">
                            <div className="font-semibold">
                              {profile.full_name ||
                                profile.user?.name ||
                                "Без име"}
                            </div>

                            <div className="mt-1 text-xs text-zinc-500">
                              {profile.user?.email || "—"}
                            </div>

                            {profile.company && (
                              <div className="mt-1 text-xs text-zinc-400">
                                {profile.company}
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <SubscriptionBadge
                              status={profile.subscription_status}
                            />
                          </td>

                          <td className="px-5 py-4 font-medium">
                            {profile.days_remaining}
                          </td>

                          <td className="px-5 py-4">
                            {formatDate(profile.subscription_summary?.ends_at)}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setShowHistory(
                                    historyOpen ? null : profile.id,
                                  )
                                }
                                className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium hover:bg-zinc-100"
                              >
                                История
                              </button>

                              {profile.can_activate_included_year &&
                              profile.activation_card_id ? (
                                canActivate ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setActivation(profile)}
                                  >
                                    Активирай първата година
                                  </Button>
                                ) : null
                              ) : profile.subscription_status !==
                                "not_activated" ? (
                                canRenew ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => openRenew(profile)}
                                  >
                                    Поднови
                                  </Button>
                                ) : null
                              ) : (
                                <span className="self-center text-xs text-zinc-500">
                                  Необходима е активна карта
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>

                        {historyOpen && (
                          <tr className="bg-zinc-50">
                            <td colSpan={5} className="px-5 py-5">
                              <h3 className="mb-3 font-semibold">
                                История на абонаментите
                              </h3>

                              <div className="space-y-2">
                                {profile.subscriptions.length === 0 && (
                                  <p className="text-sm text-zinc-500">
                                    Все още няма абонаментни периоди.
                                  </p>
                                )}
                                {[...(profile.subscriptions || [])]

                                  .sort(
                                    (a, b) =>
                                      new Date(b.starts_at).getTime() -
                                      new Date(a.starts_at).getTime(),
                                  )

                                  .map((subscription) => (
                                    <div
                                      key={subscription.id}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs"
                                    >
                                      <span className="font-medium">
                                        {PLAN_LABELS[
                                          subscription.plan as SubscriptionPlan
                                        ] ?? subscription.plan}
                                      </span>

                                      {subscription.payment && (
                                        <div className="text-zinc-500">
                                          <div>
                                            Плащане:{" "}
                                            {subscription.payment
                                              .payment_method === "cash"
                                              ? "В брой"
                                              : subscription.payment
                                                    .payment_method ===
                                                  "bank_transfer"
                                                ? "Банков превод"
                                                : "—"}
                                          </div>
                                          <div>
                                            Потвърдено на:{" "}
                                            {formatDate(
                                              subscription.payment.confirmed_at,
                                            )}
                                          </div>
                                          {subscription.payment.confirmed_by
                                            ?.name && (
                                            <div>
                                              Потвърдил:{" "}
                                              {
                                                subscription.payment
                                                  .confirmed_by.name
                                              }
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      <span className="text-zinc-500">
                                        {formatDate(subscription.starts_at)} —{" "}
                                        {formatDate(subscription.ends_at)}
                                      </span>

                                      <SubscriptionBadge
                                        status={
                                          subscription.display_status ??
                                          "inactive"
                                        }
                                      />
                                    </div>
                                  ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && !error && lastPage > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-200 px-5 py-4 text-sm">
              <span className="text-zinc-500">
                Страница {page} от {lastPage}
              </span>

              <div className="flex gap-2">
                <AdminPaginationButton direction="previous" page={page} lastPage={lastPage} setPage={setPage} className="rounded-lg border border-zinc-200 px-4 py-2 disabled:opacity-40">
                  Назад
                </AdminPaginationButton>

                <AdminPaginationButton direction="next" page={page} lastPage={lastPage} setPage={setPage} className="rounded-lg border border-zinc-200 px-4 py-2 disabled:opacity-40">
                  Напред
                </AdminPaginationButton>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={canActivate && activation !== null}
        title="Активиране на първата година"
        description={`Първите 12 месеца за ${activation?.full_name || activation?.user?.name || "клиента"} започват от момента на активиране.`}
        confirmText="Активирай"
        loading={activating}
        onClose={() => setActivation(null)}
        onConfirm={() => void activateSubscription()}
      />
      <Dialog
        open={canRenew && selected !== null}
        onOpenChange={(open) => {
          if (!open) closeRenew();
        }}
      >
        <DialogContent
          className="w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-zinc-900 [&>button:last-child]:hidden"
          onEscapeKeyDown={(event) => {
            if (renewing) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (renewing) event.preventDefault();
          }}
        >
          <DialogTitle>Подновяване на абонамент</DialogTitle>
          <DialogDescription>
            Клиент: {selected?.full_name || selected?.user?.name || "Без име"}
          </DialogDescription>

          <p className="mt-5 text-sm font-semibold text-zinc-800">
            Период на подновяване
          </p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {([1, 12] as const).map((value) => (
              <button
                key={value}
                type="button"
                disabled={renewing}
                onClick={() => changeMonths(value)}
                className={`rounded-xl border px-4 py-4 text-sm font-semibold transition ${
                  months === value
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {value === 1 ? "1 месец" : "12 месеца"}
              </button>
            ))}
          </div>

          <p className="mt-4 text-xs leading-5 text-zinc-500">
            При активен абонамент новият период започва след края на текущия.
            При изтекъл абонамент започва от момента на подновяването.
          </p>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm space-y-2">
            <div>
              Текуща валидност:{" "}
              {formatDate(selected?.subscription_summary?.ends_at)}
            </div>
            {preview ? (
              <>
                <div>
                  Начало на новия период: {formatDate(preview.starts_at)}
                </div>
                <div className="font-semibold text-emerald-700">
                  Нова валидност: {formatDate(preview.ends_at)}
                </div>
                <p className="text-xs text-zinc-500">
                  Ориентировъчна дата към момента на прегледа.
                </p>
              </>
            ) : (
              <p>
                {previewError
                  ? "Неуспешно зареждане. Затворете прозореца и опитайте отново."
                  : "Изчисляване на периода..."}
              </p>
            )}
          </div>

          <div className="mt-5">
            <label
              htmlFor="subscription-payment-method"
              className="block text-sm font-semibold text-zinc-800"
            >
              Начин на плащане
            </label>

            <SimpleSelect<"cash" | "bank_transfer">
              id="subscription-payment-method"
              value={paymentMethod}
              disabled={renewing}
              onChange={(value) => {
                setPaymentMethod(value);
                setPaymentConfirmed(false);
                pendingKey.current = generateUUID();
              }}
              options={[
                { value: "cash", label: "В брой" },
                { value: "bank_transfer", label: "Банков превод" },
              ]}
              className="mt-2"
            />
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-800">
            <input
              type="checkbox"
              checked={paymentConfirmed}
              disabled={renewing}
              onChange={(e) => setPaymentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-zinc-900"
            />

            <span>Потвърждавам, че плащането е получено.</span>
          </label>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              disabled={renewing}
              onClick={closeRenew}
              className="rounded-xl border border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 disabled:opacity-50"
            >
              Отказ
            </button>

            <button
              type="button"
              disabled={renewing || !paymentConfirmed || !preview}
              onClick={() => void renewSubscription()}
              className="rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {renewing ? "Подновяване..." : "Потвърди подновяването"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSubscriptionsPage;
