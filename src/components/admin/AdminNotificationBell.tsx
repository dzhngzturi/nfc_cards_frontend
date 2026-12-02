import {
  formatNotificationDate,
  getNotificationCustomerName as getCustomerName,
} from "../../utils/adminNotifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getAdminSubscriptionNotifications,
  getAdminUnreadNotificationCount,
  markAdminNotificationAsRead,
  markAllAdminNotificationsAsRead,
  ADMIN_NOTIFICATIONS_UPDATED,
} from "../../api/adminSubscriptionNotifications";

import type { SubscriptionNotification } from "../../api/adminSubscriptionNotifications";

const formatDate = (value?: string | null) =>
  formatNotificationDate(value, false);

export default function AdminNotificationBell() {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [notifications, setNotifications] = useState<
    SubscriptionNotification[]
  >([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const countRequest = useRef(0);
  const listRequest = useRef(0);
  const mutationLock = useRef(false);

  const loadUnreadCount = useCallback(async (signal?: AbortSignal) => {
    const version = ++countRequest.current;

    try {
      const count = await getAdminUnreadNotificationCount(signal);

      if (!signal?.aborted && version === countRequest.current) {
        setUnreadCount(count);
      }
    } catch {
      // Запазваме последния успешен брояч.
    }
  }, []);

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    const version = ++listRequest.current;

    setLoading(true);
    setError("");

    try {
      const result = await getAdminSubscriptionNotifications(
        {
          page: 1,
          per_page: 5,
        },
        signal,
      );

      if (!signal?.aborted && version === listRequest.current) {
        setNotifications(result.data);
      }
    } catch {
      if (!signal?.aborted && version === listRequest.current) {
        setError("Неуспешно зареждане на известията.");
      }
    } finally {
      if (!signal?.aborted && version === listRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  // Автоматично обновяване на брояча.
  useEffect(() => {
    const controller = new AbortController();

    void loadUnreadCount(controller.signal);

    const timer = window.setInterval(() => {
      void loadUnreadCount(controller.signal);
    }, 60_000);

    const handleFocus = () => {
      void loadUnreadCount(controller.signal);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      controller.abort();

      window.clearInterval(timer);

      window.removeEventListener("focus", handleFocus);

      countRequest.current += 1;
    };
  }, [loadUnreadCount]);

  // Зареждаме последните известия при отваряне.
  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    void loadNotifications(controller.signal);
    void loadUnreadCount(controller.signal);

    return () => {
      controller.abort();
      listRequest.current += 1;
    };
  }, [open, loadNotifications, loadUnreadCount]);

  // Синхронизация на известията между компонентите.
  useEffect(() => {
    const controller = new AbortController();

    const handleNotificationsUpdated = () => {
      void loadUnreadCount(controller.signal);

      if (open) {
        void loadNotifications(controller.signal);
      }
    };

    window.addEventListener(
      ADMIN_NOTIFICATIONS_UPDATED,
      handleNotificationsUpdated,
    );

    return () => {
      controller.abort();

      window.removeEventListener(
        ADMIN_NOTIFICATIONS_UPDATED,
        handleNotificationsUpdated,
      );
    };
  }, [open, loadUnreadCount, loadNotifications]);

  // Затваряне при клик извън панела или Escape.
  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutside);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleMarkAsRead = async (notification: SubscriptionNotification) => {
    if (notification.read_at || mutationLock.current) {
      return;
    }

    mutationLock.current = true;
    setUpdating(true);

    try {
      const result = await markAdminNotificationAsRead(notification.id);

      listRequest.current += 1;

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                read_at: result.notification.read_at,
                read_by: result.notification.read_by,
              }
            : item,
        ),
      );

      setLoading(false);

      await loadUnreadCount();
    } catch {
      toast.error("Известието не можа да бъде маркирано като прочетено.");
    } finally {
      mutationLock.current = false;
      setUpdating(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (mutationLock.current || unreadCount === 0) {
      return;
    }

    mutationLock.current = true;
    setUpdating(true);

    try {
      await markAllAdminNotificationsAsRead();

      await Promise.all([loadNotifications(), loadUnreadCount()]);

      toast.success("Всички известия са маркирани като прочетени.");
    } catch {
      toast.error("Неуспешно маркиране на известията.");
    } finally {
      mutationLock.current = false;
      setUpdating(false);
    }
  };

  const refresh = () => {
    void loadNotifications();
    void loadUnreadCount();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Камбанка */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Известия: ${unreadCount} непрочетени`}
        aria-expanded={open}
        aria-controls="admin-notification-panel"
        onClick={() => setOpen((previous) => !previous)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
          open
            ? "bg-[#111] text-white"
            : "text-[#555] hover:bg-[#f4f4f2] hover:text-[#111]"
        }`}
      >
        <Bell size={20} strokeWidth={1.8} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Панел с известия */}
      {open && (
        <section
          id="admin-notification-panel"
          aria-label="Администраторски известия"
          className="fixed left-3 right-3 top-[72px] overflow-hidden rounded-2xl border border-[#e9e9e6] bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[390px]"
        >
          {/* Заглавна част */}
          <div className="border-b border-[#e9e9e6] px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#111]">Известия</h2>

                <p className="mt-1 text-xs text-[#888]">
                  {unreadCount === 0
                    ? "Няма непрочетени известия"
                    : `Непрочетени: ${unreadCount}`}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Обнови известията"
                  title="Обнови"
                  disabled={loading || updating}
                  onClick={refresh}
                  className="rounded-lg p-2 text-[#777] hover:bg-[#f4f4f2] disabled:opacity-40"
                >
                  <RefreshCw
                    size={16}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>

                <button
                  type="button"
                  aria-label="Затвори известията"
                  onClick={() => {
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className="rounded-lg p-2 text-[#777] hover:bg-[#f4f4f2]"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={updating || loading}
                onClick={() => void handleMarkAllAsRead()}
                className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#555] hover:text-[#111] disabled:opacity-40"
              >
                <CheckCheck size={16} />
                Маркирай всички като прочетени
              </button>
            )}
          </div>

          {/* Съдържание */}
          <div className="max-h-[min(420px,55vh)] overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-3 px-5 py-12 text-[#888]">
                <Loader2 size={23} className="animate-spin" />

                <p className="text-sm">Зареждане...</p>
              </div>
            ) : error ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-red-600">{error}</p>

                <button
                  type="button"
                  onClick={refresh}
                  className="mt-3 text-xs font-semibold underline"
                >
                  Опитай отново
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f4f4f2] text-[#999]">
                  <BellOff size={25} strokeWidth={1.5} />
                </div>

                <p className="text-sm font-semibold">Няма известия</p>

                <p className="mt-1 text-xs text-[#888]">
                  Тук ще се появяват напомнянията за изтичащи абонаменти.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#eeeeeb]">
                {notifications.map((notification) => {
                  const unread = !notification.read_at;

                  return (
                    <div
                      key={notification.id}
                      className={`flex items-start gap-3 px-4 py-4 transition-colors ${
                        unread ? "bg-[#f7f7f5]" : "bg-white"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e9e9e6] bg-white text-[#555]">
                        <CalendarClock size={19} strokeWidth={1.7} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[#111]">
                            {getCustomerName(notification)}
                          </p>

                          {unread && (
                            <span
                              aria-label="Непрочетено"
                              className="h-2 w-2 shrink-0 rounded-full bg-[#111]"
                            />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-5 text-[#666]">
                          Напомняне {notification.days_before}{" "}
                          {notification.days_before === 1 ? "ден" : "дни"} преди
                          изтичане на абонамента.
                        </p>

                        <p className="mt-1 text-xs text-[#888]">
                          Валиден до:{" "}
                          {formatDate(notification.subscription?.ends_at)}
                        </p>

                        <p className="mt-2 text-[10px] text-[#999]">
                          {formatDate(notification.scheduled_for)}
                        </p>
                      </div>

                      {unread && (
                        <button
                          type="button"
                          title="Маркирай като прочетено"
                          aria-label="Маркирай като прочетено"
                          disabled={updating}
                          onClick={() => void handleMarkAsRead(notification)}
                          className="shrink-0 rounded-lg p-2 text-[#777] hover:bg-[#e9e9e6] hover:text-[#111] disabled:opacity-40"
                        >
                          <Check size={17} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Долна част */}
          <div className="border-t border-[#e9e9e6] p-3">
            <Link
              to="/dashboard/admin/notifications"
              onClick={() => setOpen(false)}
              className="block rounded-xl bg-[#111] px-4 py-3 text-center text-xs font-semibold text-white transition hover:bg-[#333]"
            >
              Всички известия
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
