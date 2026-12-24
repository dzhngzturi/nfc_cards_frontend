import { AdminPaginationButton } from "../components/admin/AdminListControls";
import {
  formatNotificationDate,
  getNotificationCustomerName,
} from "../utils/adminNotifications";
import { getApiErrorMessage } from "../api/errors";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePaginatedResource } from "../hooks/usePaginatedResource";
import { Link } from "react-router-dom";
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getAdminSubscriptionNotifications,
  getAdminUnreadNotificationCount,
  markAdminNotificationAsRead,
  markAllAdminNotificationsAsRead,
  ADMIN_NOTIFICATIONS_UPDATED,
} from "../api/adminSubscriptionNotifications";

const PER_PAGE = 20;

export default function AdminNotificationsPage() {
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateInFlight = useRef(false);

  const load = useCallback(async (signal: AbortSignal) => {
    const [result, count, all] = await Promise.all([
      getAdminSubscriptionNotifications({ page, per_page: PER_PAGE, unread_only: unreadOnly }, signal),
      getAdminUnreadNotificationCount(signal),
      unreadOnly
        ? getAdminSubscriptionNotifications({ page: 1, per_page: 1 }, signal)
        : Promise.resolve(null),
    ]);
    if (!Number.isSafeInteger(count) || count < 0 ||
        (all !== null && (!Number.isSafeInteger(all.total) || all.total < 0))) {
      throw new Error("Сървърът върна невалиден брой известия.");
    }
    return { ...result, allTotal: all?.total ?? result.total, count };
  }, [page, unreadOnly]);

  const { data, loading, error, refresh } = usePaginatedResource(
    load, page, setPage, "Неуспешно зареждане на известията.",
  );
  const notifications = data?.data ?? [];
  const lastPage = data?.last_page ?? 1;
  const total = data?.allTotal;
  const unreadCount = data?.count ?? 0;

  // API mutations emit this event; refresh always uses current filters.
  useEffect(() => {
    window.addEventListener(ADMIN_NOTIFICATIONS_UPDATED, refresh);
    return () => window.removeEventListener(ADMIN_NOTIFICATIONS_UPDATED, refresh);
  }, [refresh]);

  const changeFilter = (value: boolean) => {
    setPage(1);
    setUnreadOnly(value);
  };

  const handleMarkAsRead = async (id: number) => {
    if (updateInFlight.current || loading || error) return;

    updateInFlight.current = true;
    setUpdating(true);

    try {
      await markAdminNotificationAsRead(id);

      toast.success("Известието е маркирано като прочетено.");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Неуспешно маркиране на известието."),
      );
    } finally {
      updateInFlight.current = false;
      setUpdating(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (updateInFlight.current || loading || error || unreadCount === 0) return;

    updateInFlight.current = true;
    setUpdating(true);

    try {
      await markAllAdminNotificationsAsRead();

      toast.success("Всички известия са маркирани като прочетени.");

      setPage(1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Неуспешно маркиране на известията."),
      );
    } finally {
      updateInFlight.current = false;
      setUpdating(false);
    }
  };
  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      {/* Заглавие */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111]">
            Управление на известията
          </h1>

          <p className="mt-2 text-sm text-[#777]">
            TURITECH — история на напомнянията за абонаменти.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleMarkAllAsRead()}
          disabled={updating || loading || unreadCount === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#111] px-4 py-3 text-xs font-semibold text-white hover:bg-[#333] disabled:opacity-40"
        >
          <CheckCheck size={17} />
          Маркирай всички като прочетени
        </button>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e9e9e6] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#777]">Общо известия</p>

            <Bell size={20} className="text-[#999]" />
          </div>

          <p className="mt-2 text-3xl font-bold">{total ?? "—"}</p>
        </div>

        <div className="rounded-2xl border border-[#e9e9e6] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#777]">Непрочетени известия</p>

            <span
              className={`h-3 w-3 rounded-full ${
                unreadCount > 0 ? "bg-red-600" : "bg-[#ddd]"
              }`}
            />
          </div>

          <p className="mt-2 text-3xl font-bold">{data ? unreadCount : "—"}</p>
        </div>
      </div>

      {/* Основен панел */}
      <div className="overflow-hidden rounded-2xl border border-[#e9e9e6] bg-white">
        {/* Филтри */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e9e6] p-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={!unreadOnly}
              onClick={() => changeFilter(false)}
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                !unreadOnly
                  ? "bg-[#111] text-white"
                  : "bg-[#f4f4f2] text-[#666] hover:text-[#111]"
              }`}
            >
              Всички
            </button>

            <button
              type="button"
              aria-pressed={unreadOnly}
              onClick={() => changeFilter(true)}
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                unreadOnly
                  ? "bg-[#111] text-white"
                  : "bg-[#f4f4f2] text-[#666] hover:text-[#111]"
              }`}
            >
              Непрочетени ({data ? unreadCount : "—"})
            </button>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || updating}
            className="inline-flex items-center gap-2 rounded-xl border border-[#e9e9e6] px-3 py-2.5 text-xs font-semibold text-[#666] hover:bg-[#f4f4f2] disabled:opacity-40"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Обнови
          </button>
        </div>

        {/* Зареждане */}
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-[#888]">
            <Loader2 size={26} className="animate-spin" />
            <p className="text-sm">Зареждане...</p>
          </div>
        ) : error ? (
          <div className="py-16 text-center">
            <p className="text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 text-sm font-semibold underline"
            >
              Опитай отново
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f4f4f2] text-[#999]">
              <BellOff size={28} strokeWidth={1.5} />
            </div>

            <h2 className="text-base font-semibold">
              {unreadOnly ? "Няма непрочетени известия" : "Няма известия"}
            </h2>

            <p className="mt-2 text-sm text-[#888]">
              Тук ще се показва историята на напомнянията.
            </p>
          </div>
        ) : (
          <>
            {/* Таблица */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="border-b border-[#e9e9e6] bg-[#f8f8f7]">
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-[#777]">
                    <th className="px-5 py-4">Клиент</th>
                    <th className="px-5 py-4">Напомняне</th>
                    <th className="px-5 py-4">Валиден до</th>
                    <th className="px-5 py-4">Дата на известие</th>
                    <th className="px-5 py-4">Статус</th>
                    <th className="px-5 py-4">Прочетено на</th>
                    <th className="px-5 py-4 text-right">Действия</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eeeeeb]">
                  {notifications.map((notification) => {
                    const unread = !notification.read_at;

                    const customerName =
                      getNotificationCustomerName(notification);

                    return (
                      <tr
                        key={notification.id}
                        className={unread ? "bg-[#f7f7f5]" : "bg-white"}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {unread && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#111]" />
                            )}

                            <p className="text-sm font-semibold">
                              {customerName}
                            </p>
                          </div>

                          <p className="mt-1 text-xs text-[#888]">
                            {notification.profile?.user?.email || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              notification.days_before === 1
                                ? "bg-red-50 text-red-700"
                                : notification.days_before === 7
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-[#f0f0ee] text-[#666]"
                            }`}
                          >
                            {notification.days_before}{" "}
                            {notification.days_before === 1 ? "ден" : "дни"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-[#555]">
                          {formatNotificationDate(
                            notification.subscription?.ends_at,
                          )}
                        </td>

                        <td className="px-5 py-4 text-xs text-[#555]">
                          {formatNotificationDate(notification.scheduled_for)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ${
                              unread
                                ? "bg-[#111] text-white"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {unread ? "Непрочетено" : "Прочетено"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-[#777]">
                          {formatNotificationDate(notification.read_at)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {unread && (
                              <button
                                type="button"
                                title="Маркирай като прочетено"
                                aria-label="Маркирай като прочетено"
                                disabled={updating}
                                onClick={() =>
                                  void handleMarkAsRead(notification.id)
                                }
                                className="rounded-lg border border-[#e9e9e6] bg-white p-2 hover:bg-[#eeeeeb] disabled:opacity-40"
                              >
                                <Check size={16} />
                              </button>
                            )}

                            <Link
                              to="/dashboard/admin/subscriptions"
                              title="Към абонаментите"
                              aria-label="Към абонаментите"
                              className="rounded-lg border border-[#e9e9e6] bg-white p-2 hover:bg-[#eeeeeb]"
                            >
                              <ArrowUpRight size={16} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Странициране */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9e9e6] px-5 py-4">
              <p className="text-xs text-[#777]">
                Страница {page} от {lastPage}
              </p>

              <div className="flex items-center gap-2">
                <AdminPaginationButton
                  direction="previous"
                  page={page}
                  lastPage={lastPage}
                  setPage={setPage}
                  busy={updating}
                  className="rounded-lg border border-[#e9e9e6] p-2 hover:bg-[#f4f4f2] disabled:opacity-30"
                >
                  <ChevronLeft size={17} />
                </AdminPaginationButton>

                <span className="px-2 text-sm font-semibold">{page}</span>

                <AdminPaginationButton
                  direction="next"
                  page={page}
                  lastPage={lastPage}
                  setPage={setPage}
                  busy={updating}
                  className="rounded-lg border border-[#e9e9e6] p-2 hover:bg-[#f4f4f2] disabled:opacity-30"
                >
                  <ChevronRight size={17} />
                </AdminPaginationButton>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
