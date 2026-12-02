import api from "./client";

export type SubscriptionStatus =
    | "active"
    | "expired"
    | "not_activated";

export type SubscriptionPlan =
    | "included_year"
    | "renewal_year"
    | "renewal_month";

export type MySubscription = {
    status: SubscriptionStatus;
    plan: SubscriptionPlan | null;
    starts_at: string | null;
    ends_at: string | null;
    days_remaining: number;
    is_active: boolean;
};

export async function getMySubscription(
    signal?: AbortSignal,
): Promise<MySubscription> {
    const { data } = await api.get<MySubscription>(
        "/dashboard/subscription",
        { signal },
    );

    return data;
}