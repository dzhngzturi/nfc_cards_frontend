// Keep in sync with App\Support\AdminPermissions and the admin API routes.
export type Role = "super_admin" | "admin" | "user";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  permissions?: string[];
};

export const adminPermissionLabels = {
  "users.manage": "Клиенти",
  "cards.manage": "Визитки",
  "subscriptions.manage": "Абонаменти",
  "payments.confirm": "Потвърждаване на плащания",
  "orders.manage": "Поръчки",
  "products.manage": "Продукти",
  "categories.manage": "Категории",
  "site.manage": "Съдържание на сайта",
  "analytics.view": "Анализи",
  "inquiries.manage": "Запитвания",
  "notifications.manage": "Известия",
} as const;

export type AdminPermission = keyof typeof adminPermissionLabels;

export function isAdminPermission(permission: string): permission is AdminPermission {
  return Object.prototype.hasOwnProperty.call(adminPermissionLabels, permission);
}

export function getAdminPermissionLabel(permission: string): string {
  return isAdminPermission(permission) ? adminPermissionLabels[permission] : permission;
}

export const isAdministrativeRole = (role?: Role): boolean =>
  role === "admin" || role === "super_admin";

export function hasPermission(user: User | null, ...permissions: string[]): boolean {
  // Unknown permissions are also denied for super admins by User::hasPermission.
  if (!user || !isAdministrativeRole(user.role) || permissions.length === 0 ||
      !permissions.every(isAdminPermission)) return false;

  return user.role === "super_admin" ||
    permissions.every((permission) => (user.permissions ?? []).includes(permission));
}

// Match the requirements on the corresponding Laravel write endpoints.
export const adminActions = {
  createCards: ["cards.manage", "subscriptions.manage"],
  editCards: ["cards.manage", "subscriptions.manage"],
  activateCard: ["cards.manage", "subscriptions.manage"],
  confirmPayment: ["orders.manage", "payments.confirm"],
  renewSubscription: ["subscriptions.manage", "payments.confirm"],
} as const satisfies Record<string, readonly AdminPermission[]>;

// null means super-admin only; it is not an unprotected route.
const adminSections = {
  "site-content": "site.manage",
  categories: "categories.manage",
  products: "products.manage",
  orders: "orders.manage",
  "payment-settings": null,
  cards: "cards.manage",
  subscriptions: "subscriptions.manage",
  notifications: "notifications.manage",
  users: "users.manage",
  analytics: "analytics.view",
  inquiries: "inquiries.manage",
  staff: null,
} as const satisfies Record<string, AdminPermission | null>;

type AdminSection = keyof typeof adminSections;

function knownSection(path: string): AdminSection | null {
  const segments = path.replace(/\/$/, "").split("/");
  const [root, dashboard, admin, section, ...detail] = segments;

  if (root !== "" || dashboard !== "dashboard" || admin !== "admin" ||
      !section || !Object.prototype.hasOwnProperty.call(adminSections, section) ||
      detail.some((segment) => !segment)) return null;

  if (detail.length === 0) return section as AdminSection;
  // Match actual nested routes from App.tsx (IDs and UIDs are validated by
  // their page/API; this guard only decides access to the route).
  if ((section === "products" || section === "orders" || section === "inquiries") &&
      detail.length === 1) return section;
  if (section === "analytics" && detail.length === 2 && detail[0] === "cards") {
    return section;
  }
  return null;
}

export function canAccessAdminPath(user: User | null, path: string): boolean {
  const section = knownSection(path);
  if (!user || !section || !isAdministrativeRole(user.role)) return false;
  const permission = adminSections[section];
  return permission === null
    ? user.role === "super_admin"
    : hasPermission(user, permission);
}
