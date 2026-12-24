import { describe, it, expect } from "vitest";
import {
  parseAdminUsers, parseAdminStaff, parseAdminCards, parseCardOwnerOptions,
  parseAdminInquiryPage, scopeCardOwners,
} from "../src/features/collections/adminRows";

const user = { id: 1, name: "Client", email: "client@example.test", role: "user", is_active: true, created_at: null };
const staff = { id: 1, name: "Staff", email: "staff@example.test", permissions: ["cards.manage"], is_active: true };
const owner = { id: 1, name: "Client", email: "client@example.test" };
const subscription = { status: "not_activated", plan: null, starts_at: null, ends_at: null, days_remaining: 0, is_active: false };
const card = { id: 1, uid: "CARD-1", label: null, status: "active", subscription_summary: subscription, user: null, profile: null, created_at: null, last_scanned_at: null };
const inquiry = { id: 1, full_name: "Client", email: "client@example.test", phone: "123", message: "Hello",
  business_type: null, status: "new", created_at: "2026-12-24", updated_at: null, source: "website",
  referrer: null, utm_source: null, utm_medium: null, utm_campaign: null };
const pagination = { current_page: 1, last_page: 1, total: 1 };
const cardsPage = (data: unknown) => ({ ...pagination, data });
const inquiryPage = (inquiries: unknown) => ({ ok: true, pagination, inquiries });

describe("admin customer rows", () => {
  it("accepts a user list", () => expect(parseAdminUsers({ users: [user] })).toEqual([user]));
  it("accepts an empty list", () => expect(parseAdminUsers({ users: [] })).toEqual([]));
  for (const [index, invalid] of [null, {}, { users: null }, { users: [user, user] }, { users: Array(1) },
    { users: [{ ...user, id: "1" }] }, { users: [{ ...user, id: 0 }] },
    { users: [{ ...user, name: [] }] }, { users: [{ ...user, role: "unknown" }] },
    { users: [{ ...user, is_active: 1 }] }, { users: [{ ...user, created_at: 4 }] }].entries()) {
    it(`rejects invalid customer response ${index}`, () => expect(() => parseAdminUsers(invalid)).toThrow());
  }
});

describe("staff rows and permissions", () => {
  it("accepts a staff list", () => expect(parseAdminStaff({ staff: [staff], available_permissions: ["cards.manage"] }))
    .toEqual({ staff: [staff], available_permissions: ["cards.manage"] }));
  it("accepts null permissions", () => expect(parseAdminStaff({ staff: [{ ...staff, permissions: null }], available_permissions: [] }).staff[0].permissions).toBe(null));
  it("accepts empty lists", () => expect(parseAdminStaff({ staff: [], available_permissions: [] })).toEqual({ staff: [], available_permissions: [] }));
  for (const [index, invalid] of [{ staff: [], available_permissions: null }, { staff: [], available_permissions: ["x", "x"] },
    { staff: [], available_permissions: [""] }, { staff: [], available_permissions: [3] }, { staff: [], available_permissions: Array(1) },
    { staff: [staff, staff], available_permissions: [] }, { staff: [null], available_permissions: [] },
    { staff: [{ ...staff, permissions: "cards.manage" }], available_permissions: [] },
    { staff: [{ ...staff, permissions: ["x", "x"] }], available_permissions: [] },
    { staff: [{ ...staff, is_active: "true" }], available_permissions: [] },
    { staff: [{ ...staff, role: "super_admin" }], available_permissions: [] }].entries()) {
    it(`rejects invalid staff response ${index}`, () => expect(() => parseAdminStaff(invalid)).toThrow());
  }
});

describe("card owner options", () => {
  it("preserves permitted email", () => expect(scopeCardOwners(parseCardOwnerOptions([owner]), true)).toEqual([owner]));
  it("removes email for a restricted selector without mutating input", () => {
    const rows = parseCardOwnerOptions([owner]);
    expect(scopeCardOwners(rows, false)).toEqual([{ id: 1, name: "Client" }]);
    expect(rows).toEqual([owner]);
  });
  it("accepts missing email", () => expect(parseCardOwnerOptions([{ id: 1, name: "Client" }])).toEqual([{ id: 1, name: "Client" }]));
  it("drops extra fields", () => expect(parseCardOwnerOptions([{ ...owner, secret: "do not retain" }])).toEqual([owner]));
  it("accepts no owners", () => expect(parseCardOwnerOptions([])).toEqual([]));
  for (const [index, invalid] of [null, {}, [owner, owner], Array(1), [{ ...owner, id: -1 }],
    [{ ...owner, name: 7 }], [{ ...owner, email: {} }]].entries()) {
    it(`rejects invalid owner response ${index}`, () => expect(() => parseCardOwnerOptions(invalid)).toThrow());
  }
});

describe("admin card rows and pagination", () => {
  it("accepts an unassigned card", () => expect(parseAdminCards(cardsPage([card]))).toEqual(cardsPage([card])));
  it("accepts active subscription and assigned profile", () => {
    const row = { ...card, user: owner, profile: { id: 2, subscriptions: [{ id: 9, plan: "included_year", status: "active", starts_at: "2026-12-24", ends_at: "2027-12-24" }] },
      subscription_summary: { ...subscription, status: "active", plan: "included_year", starts_at: "2026-12-24", ends_at: "2027-12-24", days_remaining: 365, is_active: true } };
    expect(parseAdminCards(cardsPage([row])).data).toEqual([row]);
  });
  it("accepts an empty out-of-range page for B14 correction", () => expect(parseAdminCards({ current_page: 3, last_page: 1, total: 0, data: [] })).toEqual({ current_page: 3, last_page: 1, total: 0, data: [] }));
  for (const [index, invalid] of [null, { ...cardsPage([]), current_page: 0 }, { ...cardsPage([]), last_page: 1.5 },
    { ...cardsPage([]), total: -1 }, { ...cardsPage([]), total: "1" }, cardsPage([card, card]),
    cardsPage(Array(1)), cardsPage([{ ...card, uid: "" }]), cardsPage([{ ...card, status: "unknown" }]),
    cardsPage([{ ...card, label: {} }]), cardsPage([{ ...card, user: { ...owner, email: null } }]),
    cardsPage([{ ...card, profile: { id: 0 } }]), cardsPage([{ ...card, profile: { id: 1, subscriptions: [null] } }]),
    cardsPage([{ ...card, subscription_summary: null }]), cardsPage([{ ...card, subscription_summary: { ...subscription, status: "invalid" } }]),
    cardsPage([{ ...card, subscription_summary: { ...subscription, plan: "invalid" } }]),
    cardsPage([{ ...card, subscription_summary: { ...subscription, days_remaining: -1 } }]),
    cardsPage([{ ...card, subscription_summary: { ...subscription, ends_at: 3 } }])].entries()) {
    it(`rejects invalid card response ${index}`, () => expect(() => parseAdminCards(invalid)).toThrow());
  }
});

describe("inquiry collection normalization", () => {
  it("normalizes pagination and data", () => expect(parseAdminInquiryPage(inquiryPage([inquiry]))).toEqual({ ...pagination, data: [inquiry] }));
  it("accepts empty inquiries", () => expect(parseAdminInquiryPage({ ok: true, pagination: { ...pagination, total: 0 }, inquiries: [] }).data).toEqual([]));
  for (const [index, invalid] of [null, { ...inquiryPage([]), ok: false }, { ...inquiryPage([]), pagination: null },
    { ...inquiryPage([]), pagination: { ...pagination, current_page: "1" } }, inquiryPage([inquiry, inquiry]),
    inquiryPage(Array(1)), inquiryPage([{ ...inquiry, status: "invalid" }]), inquiryPage([{ ...inquiry, message: {} }]),
    inquiryPage([{ ...inquiry, full_name: null }]), inquiryPage([{ ...inquiry, utm_source: 3 }]),
    inquiryPage([{ ...inquiry, created_at: null }])].entries()) {
    it(`rejects invalid inquiry response ${index}`, () => expect(() => parseAdminInquiryPage(invalid)).toThrow());
  }
});
