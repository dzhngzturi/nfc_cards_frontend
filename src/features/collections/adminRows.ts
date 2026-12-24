import type { AdminUser } from "../../api/adminUsers";
import type { Staff, StaffList } from "../../api/adminStaff";
import type { AdminCard, CardOwnerOption, CardsPaginator } from "../../api/adminCards";
import type { AdminInquiry, InquiryPage } from "../../api/adminInquiries";
import type { MySubscription } from "../../api/subscription";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function id(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function text(value: unknown): value is string { return typeof value === "string"; }
function nullableText(value: unknown): value is string | null { return value === null || text(value); }
function optionalText(value: unknown): boolean { return value === undefined || nullableText(value); }
function distinctStrings(value: unknown): value is string[] {
  return Array.isArray(value) && Array.from(value).every(item => text(item) && item.trim() !== "") &&
    new Set(value).size === value.length;
}
function rows<T extends { id: number }>(value: unknown, guard: (item: unknown) => item is T): T[] {
  if (!Array.isArray(value)) throw new Error("Сървърът върна невалиден списък.");
  const result: T[] = [];
  const seen = new Set<number>();
  for (const item of value) {
    if (!guard(item) || seen.has(item.id)) throw new Error("Сървърът върна невалидни или дублирани записи.");
    seen.add(item.id);
    result.push(item);
  }
  return result;
}
function isUser(value: unknown): value is AdminUser {
  return record(value) && id(value.id) && text(value.name) && text(value.email) &&
    (value.role === "user" || value.role === "admin" || value.role === "super_admin") &&
    typeof value.is_active === "boolean" && nullableText(value.created_at);
}
export function parseAdminUsers(value: unknown): AdminUser[] {
  return rows(record(value) ? value.users : undefined, isUser);
}
function isStaff(value: unknown): value is Staff {
  return record(value) && id(value.id) && text(value.name) && text(value.email) &&
    (value.role === undefined || value.role === "admin") &&
    (value.permissions === null || distinctStrings(value.permissions)) && typeof value.is_active === "boolean";
}
export function parseAdminStaff(value: unknown): StaffList {
  if (!record(value) || !distinctStrings(value.available_permissions)) {
    throw new Error("Сървърът върна невалидни права на служителите.");
  }
  return { staff: rows(value.staff, isStaff), available_permissions: value.available_permissions };
}
function isOwner(value: unknown): value is CardOwnerOption {
  return record(value) && id(value.id) && text(value.name) &&
    (value.email === undefined || text(value.email));
}
export function parseCardOwnerOptions(value: unknown): CardOwnerOption[] {
  return rows(value, isOwner).map(({ id, name, email }) => ({
    id, name, ...(email === undefined ? {} : { email }),
  }));
}
/** The selector never displays or retains an email without the corresponding UI permission. */
export function scopeCardOwners(value: CardOwnerOption[], canSeeEmail: boolean): CardOwnerOption[] {
  return canSeeEmail ? value : value.map(({ id, name }) => ({ id, name }));
}
function isSubscription(value: unknown): value is MySubscription {
  return record(value) &&
    (value.status === "active" || value.status === "expired" || value.status === "not_activated") &&
    (value.plan === null || value.plan === "included_year" || value.plan === "renewal_year" || value.plan === "renewal_month") &&
    nullableText(value.starts_at) && nullableText(value.ends_at) &&
    count(value.days_remaining) && typeof value.is_active === "boolean";
}
function isPeriod(value: unknown): boolean {
  return record(value) && id(value.id) && text(value.plan) && text(value.status) &&
    text(value.starts_at) && text(value.ends_at);
}
function isProfile(value: unknown): boolean {
  return record(value) && id(value.id) &&
    (value.subscriptions === undefined ||
      (Array.isArray(value.subscriptions) && Array.from(value.subscriptions).every(isPeriod)));
}
function isCard(value: unknown): value is AdminCard {
  return record(value) && id(value.id) && text(value.uid) && value.uid.trim() !== "" &&
    nullableText(value.label) && (value.status === "active" || value.status === "inactive") &&
    isSubscription(value.subscription_summary) && optionalText(value.last_scanned_at) && optionalText(value.created_at) &&
    (value.profile == null || isProfile(value.profile)) &&
    (value.user == null || (isOwner(value.user) && text(value.user.email)));
}
function paginator(value: unknown) {
  if (!record(value) || !id(value.current_page) || !id(value.last_page) || !count(value.total)) {
    throw new Error("Сървърът върна невалидна страница.");
  }
  return { current_page: value.current_page, last_page: value.last_page, total: value.total };
}
export function parseAdminCards(value: unknown): CardsPaginator {
  const pagination = paginator(value);
  return { ...pagination, data: rows(record(value) ? value.data : undefined, isCard) };
}
function isInquiry(value: unknown): value is AdminInquiry {
  return record(value) && id(value.id) && text(value.full_name) && text(value.email) &&
    text(value.phone) && text(value.message) && nullableText(value.business_type) &&
    (value.status === "new" || value.status === "contacted" || value.status === "closed") &&
    text(value.created_at) && nullableText(value.source) && nullableText(value.referrer) &&
    nullableText(value.utm_source) && nullableText(value.utm_medium) && nullableText(value.utm_campaign) &&
    optionalText(value.ip) && optionalText(value.user_agent) && optionalText(value.updated_at);
}
export function parseAdminInquiryPage(value: unknown): InquiryPage {
  if (!record(value) || value.ok !== true) throw new Error("Сървърът върна невалидни запитвания.");
  return { ...paginator(value.pagination), data: rows(value.inquiries, isInquiry) };
}
