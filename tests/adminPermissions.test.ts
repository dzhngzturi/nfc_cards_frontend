import { describe, expect, it } from "vitest";
import {
  adminActions,
  adminPermissionLabels,
  canAccessAdminPath,
  getAdminPermissionLabel,
  hasPermission,
  isAdminPermission,
  isAdministrativeRole,
  type Role,
  type User,
} from "../src/context/permissions";

function account(role: Role, permissions: string[] = []): User {
  return { id: 1, name: "Test", email: "test@example.test", role, permissions };
}

const allPermissions = Object.keys(adminPermissionLabels);
const superAdmin = account("super_admin");
const allStaff = account("admin", allPermissions);
const customer = account("user", allPermissions);

const routes = [
  ["site-content", "site.manage"],
  ["categories", "categories.manage"],
  ["products", "products.manage"],
  ["products/new", "products.manage"],
  ["products/42", "products.manage"],
  ["orders", "orders.manage"],
  ["orders/42", "orders.manage"],
  ["cards", "cards.manage"],
  ["subscriptions", "subscriptions.manage"],
  ["notifications", "notifications.manage"],
  ["users", "users.manage"],
  ["analytics", "analytics.view"],
  ["analytics/cards/example-uid", "analytics.view"],
  ["inquiries", "inquiries.manage"],
  ["inquiries/42", "inquiries.manage"],
] as const;

describe("centralized administrative permissions", () => {
  it.each(["super_admin", "admin"] as const)("recognizes administrative role %s", (role) => {
    expect(isAdministrativeRole(role)).toBe(true);
  });

  it("denies administrative privileges for customers and unknown/absent users", () => {
    expect(isAdministrativeRole("user")).toBe(false);
    expect(isAdministrativeRole(undefined)).toBe(false);
    expect(hasPermission(customer, "cards.manage")).toBe(false);
    expect(hasPermission(null, "cards.manage")).toBe(false);
  });

  it("keeps all 11 known Laravel permission names in one registry", () => {
    expect(allPermissions.sort()).toEqual([
      "analytics.view", "cards.manage", "categories.manage", "inquiries.manage",
      "notifications.manage", "orders.manage", "payments.confirm", "products.manage",
      "site.manage", "subscriptions.manage", "users.manage",
    ]);
  });

  it.each(["unknown.permission", "__proto__", "constructor", "toString"])(
    "denies unknown permission %s even for a super admin", (permission) => {
      expect(isAdminPermission(permission)).toBe(false);
      expect(hasPermission(superAdmin, permission)).toBe(false);
      expect(hasPermission(account("admin", [permission]), permission)).toBe(false);
      expect(hasPermission(superAdmin, "cards.manage", permission)).toBe(false);
    },
  );

  it("fails closed for missing or empty permission requirements", () => {
    expect(hasPermission(superAdmin)).toBe(false);
    expect(hasPermission(allStaff)).toBe(false);
    expect(hasPermission({ ...account("admin"), permissions: undefined }, "products.manage")).toBe(false);
  });

  it("uses readable labels without interpreting unknown names as inherited properties", () => {
    expect(getAdminPermissionLabel("products.manage")).toBe("Продукти");
    expect(getAdminPermissionLabel("constructor")).toBe("constructor");
  });

  it.each(routes)("matches the Laravel access requirement for %s", (section, permission) => {
    const path = `/dashboard/admin/${section}`;
    expect(canAccessAdminPath(account("admin", [permission]), path)).toBe(true);
    expect(canAccessAdminPath(account("admin"), path)).toBe(false);
    expect(canAccessAdminPath(account("admin", allPermissions.filter((p) => p !== permission)), path)).toBe(false);
    expect(canAccessAdminPath(superAdmin, path)).toBe(true);
    expect(canAccessAdminPath(customer, path)).toBe(false);
    expect(canAccessAdminPath(null, path)).toBe(false);
  });

  it.each(["staff", "payment-settings"])("restricts %s to the super admin even if staff have every permission", (section) => {
    const path = `/dashboard/admin/${section}`;
    expect(canAccessAdminPath(superAdmin, path)).toBe(true);
    expect(canAccessAdminPath(allStaff, path)).toBe(false);
    expect(canAccessAdminPath(customer, path)).toBe(false);
  });

  it.each([
    "/dashboard", "/dashboard/cards", "/other/products", "/dashboard/other/products",
    "/dashboard/admin/unknown", "/dashboard/admin/__proto__", "/dashboard/admin/constructor",
    "/dashboard/admin/analytics/not-cards/uid", "/dashboard/admin/cards/unsupported",
    "/dashboard/admin/products/42/unsupported", "/dashboard/admin/products//42",
    "/dashboard/admin/staff/42", "/dashboard/admin", "/admin/products",
  ])("rejects unknown/non-admin path %s", (path) => {
    expect(canAccessAdminPath(superAdmin, path)).toBe(false);
    expect(canAccessAdminPath(allStaff, path)).toBe(false);
  });

  it("supports a trailing slash on a known route", () => {
    expect(canAccessAdminPath(account("admin", ["products.manage"]), "/dashboard/admin/products/")).toBe(true);
  });

  it("allows products without the separate category-management permission", () => {
    const staff = account("admin", ["products.manage"]);
    expect(canAccessAdminPath(staff, "/dashboard/admin/products/new")).toBe(true);
    expect(canAccessAdminPath(staff, "/dashboard/admin/categories")).toBe(false);
  });

  it("requires both card and subscription permissions for creation, editing and activation", () => {
    for (const action of ["createCards", "editCards", "activateCard"] as const) {
      expect(hasPermission(account("admin", ["cards.manage"]), ...adminActions[action])).toBe(false);
      expect(hasPermission(account("admin", ["subscriptions.manage"]), ...adminActions[action])).toBe(false);
      expect(hasPermission(account("admin", ["users.manage"]), ...adminActions[action])).toBe(false);
      expect(hasPermission(account("admin", ["cards.manage", "subscriptions.manage"]), ...adminActions[action])).toBe(true);
      expect(hasPermission(superAdmin, ...adminActions[action])).toBe(true);
      expect(hasPermission(customer, ...adminActions[action])).toBe(false);
    }
  });

  it("allows read-only card access without subscription permission", () => {
    const staff = account("admin", ["cards.manage"]);
    expect(canAccessAdminPath(staff, "/dashboard/admin/cards")).toBe(true);
    expect(hasPermission(staff, ...adminActions.createCards)).toBe(false);
    expect(hasPermission(staff, ...adminActions.editCards)).toBe(false);
  });

  it("requires both order management and payment confirmation to mark a payment", () => {
    expect(hasPermission(account("admin", ["orders.manage"]), ...adminActions.confirmPayment)).toBe(false);
    expect(hasPermission(account("admin", ["payments.confirm"]), ...adminActions.confirmPayment)).toBe(false);
    expect(hasPermission(account("admin", ["orders.manage", "payments.confirm"]), ...adminActions.confirmPayment)).toBe(true);
  });

  it("requires both subscription management and payment confirmation to renew a subscription", () => {
    expect(hasPermission(account("admin", ["subscriptions.manage"]), ...adminActions.renewSubscription)).toBe(false);
    expect(hasPermission(account("admin", ["payments.confirm"]), ...adminActions.renewSubscription)).toBe(false);
    expect(hasPermission(account("admin", ["subscriptions.manage", "payments.confirm"]), ...adminActions.renewSubscription)).toBe(true);
  });
});
