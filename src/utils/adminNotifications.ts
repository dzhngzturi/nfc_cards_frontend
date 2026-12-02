import type { SubscriptionNotification } from "../api/adminSubscriptionNotifications";

export function formatNotificationDate(value?: string | null, withTime = true) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("bg-BG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } as const : {}),
    timeZone: "Europe/Sofia",
  }).format(date);
}

export function getNotificationCustomerName(notification: SubscriptionNotification): string {
  return notification.profile?.full_name || notification.profile?.user?.name || "Клиент";
}
