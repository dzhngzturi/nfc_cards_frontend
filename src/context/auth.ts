import { createContext, useContext } from "react";

export type Role = "super_admin" | "admin" | "user";

export const isAdministrativeRole = (role?: Role): boolean =>
    role === "admin" || role === "super_admin";

export type User = {
    id: number;
    name: string;
    email: string;
    role: Role;
    permissions?: string[];
};

export function hasPermission(user: User | null, ...permissions: string[]): boolean {
    if (!user || !isAdministrativeRole(user.role)) return false;
    return user.role === "super_admin" || permissions.every(permission => (user.permissions ?? []).includes(permission));
}

export const adminActions = {
    editCards: ["cards.manage", "subscriptions.manage"],
    createCards: ["cards.manage", "subscriptions.manage", "users.manage"],
    confirmPayment: ["orders.manage", "payments.confirm"],
    renewSubscription: ["subscriptions.manage", "payments.confirm"],
} as const;

export function canAccessAdminPath(user: User | null, path: string): boolean {
    const section = path.replace(/^\/dashboard\//, "").replace(/^\//, "").split("/")[1];
    const permissions: Record<string, string | null> = { "site-content": "site.manage", "categories": "categories.manage", "products": "products.manage", "orders": "orders.manage", "payment-settings": null, "cards": "cards.manage", "subscriptions": "subscriptions.manage", "notifications": "notifications.manage", "users": "users.manage", "analytics": "analytics.view", "inquiries": "inquiries.manage", "staff": null };
    if (!user || !Object.prototype.hasOwnProperty.call(permissions, section)) return false;
    if (user.role === "super_admin") return true;
    const permission = permissions[section];
    return permission !== null && hasPermission(user, permission);
}

type AuthContextType = {
    user: User | null;
    loading: boolean;
    sessionUnavailable: boolean;
    retrySession: () => Promise<void>;
    isAdmin: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
};

export const AuthContext =
    createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const ctx = useContext(AuthContext);

    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return ctx;
};