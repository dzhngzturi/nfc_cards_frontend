
import api from "./client";
import type { LaravelPage } from "./adminOrders";

export type SubscriptionNotification = {
    id: number;
    profile_id: number;
    subscription_id: number;
    days_before: number;
    channel: "admin";
    status: string;
    scheduled_for: string;
    read_at: string | null;
    read_by: number | null;
    created_at: string;
    updated_at: string;

    profile?: {
        id: number;
        user_id: number;
        full_name: string | null;
        company: string | null;

        user?: {
            id: number;
            name: string;
            email: string;
        } | null;
    } | null;

    subscription?: {
        id: number;
        profile_id: number;
        plan: string;
        starts_at: string;
        ends_at: string;
    } | null;
};

export type AdminNotificationFilters = {
    page?: number;
    per_page?: number;
    unread_only?: boolean;
};

export type UnreadCountResponse = {
    unread_count: number;
};

export type MarkAsReadResponse = {
    message: string;
    notification: SubscriptionNotification;
};

export type MarkAllAsReadResponse = {
    message: string;
    updated_count: number;
};

const BASE_PATH = "/admin/subscription-notifications";

export const ADMIN_NOTIFICATIONS_UPDATED =
    "turitech:admin-notifications-updated";

export function notifyAdminNotificationsUpdated(): void {
    window.dispatchEvent(
        new Event(ADMIN_NOTIFICATIONS_UPDATED),
    );
}

export async function getAdminSubscriptionNotifications(
    filters: AdminNotificationFilters = {},
    signal?: AbortSignal,
): Promise<LaravelPage<SubscriptionNotification>> {
    const { data } = await api.get<
        LaravelPage<SubscriptionNotification>
    >(BASE_PATH, {
        signal,
        params: {
            ...(filters.page
                ? { page: filters.page }
                : {}),

            ...(filters.per_page
                ? { per_page: filters.per_page }
                : {}),

            ...(filters.unread_only
                ? { unread_only: 1 }
                : {}),
        },
    });

    return data;
}

export async function getAdminUnreadNotificationCount(
    signal?: AbortSignal,
): Promise<number> {
    const { data } = await api.get<UnreadCountResponse>(
        `${BASE_PATH}/unread-count`,
        { signal },
    );

    return data.unread_count;
}

export async function markAdminNotificationAsRead(id: number,): Promise<MarkAsReadResponse> {
    const { data } = await api.patch<MarkAsReadResponse>(
        `${BASE_PATH}/${id}/read`,
    );

    notifyAdminNotificationsUpdated();

    return data;
}

export async function markAllAdminNotificationsAsRead(): Promise<MarkAllAsReadResponse> {
    const { data } = await api.patch<MarkAllAsReadResponse>(
        `${BASE_PATH}/read-all`,
    );

    notifyAdminNotificationsUpdated();

    return data;
}
