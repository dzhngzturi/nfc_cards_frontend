import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { getPaymentMethods, getAdminPaymentMethods, saveAdminPaymentMethods } from "../src/api/payments";
import { getCustomerCards } from "../src/api/customerCards";
import { getContactLeads, deleteContactLead } from "../src/api/contactLeads";
import { sendPublicInquiry } from "../src/api/publicInquiries";

vi.mock("../src/api/client", () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

beforeEach(() => { vi.resetAllMocks(); });

describe("payment settings API", () => {
  const methods = { cash_on_delivery: true, bank_transfer: false };
  it("loads the public methods", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { payment_methods: methods } });
    expect(await getPaymentMethods()).toEqual(methods);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/public/payment-methods");
  });
  it("loads admin methods with cancellation support", async () => {
    const signal = new AbortController().signal;
    vi.mocked(api.get).mockResolvedValue({ data: { payment_methods: methods } });
    expect(await getAdminPaymentMethods(signal)).toEqual(methods);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/admin/payment-settings", { signal });
  });
  it("saves only the existing payment fields and checks acknowledgement", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { ok: true, payment_methods: methods } });
    expect(await saveAdminPaymentMethods(methods)).toEqual(methods);
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/admin/payment-settings", methods);
  });
  it("preserves an API response where both methods are inactive", async () => {
    const disabled = { cash_on_delivery: false, bank_transfer: false };
    vi.mocked(api.get).mockResolvedValue({ data: { payment_methods: disabled } });
    expect(await getPaymentMethods()).toEqual(disabled);
  });
  it.each([null, {}, { payment_methods: {} }, { payment_methods: { cash_on_delivery: "true", bank_transfer: false } }])("rejects malformed response %#", async data => {
    vi.mocked(api.get).mockResolvedValue({ data });
    await expect(getPaymentMethods()).rejects.toThrow();
  });
  it("rejects disabling both payment methods before sending a request", async () => {
    await expect(saveAdminPaymentMethods({ cash_on_delivery: false, bank_transfer: false })).rejects.toThrow();
    expect(api.put).not.toHaveBeenCalled();
  });
  it("requires save acknowledgement", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { ok: false, payment_methods: methods } });
    await expect(saveAdminPaymentMethods(methods)).rejects.toThrow();
  });
});

describe("customer card API", () => {
  const card = { id: 1, uid: "card-123", label: null, status: "active", profile: null };
  it("loads cards from the existing endpoint and allows null profile", async () => {
    const signal = new AbortController().signal;
    vi.mocked(api.get).mockResolvedValue({ data: [card] });
    expect(await getCustomerCards(signal)).toEqual([card]);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/cards", { signal });
  });
  it("accepts an empty card list", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    expect(await getCustomerCards()).toEqual([]);
  });
  it.each([null, {}, [null], [{ ...card, id: "1" }], [{ ...card, status: "unknown" }], [card, card], [{ ...card, profile: { full_name: {} } }]].map(data => [data]))("rejects malformed cards %#", async data => {
    vi.mocked(api.get).mockResolvedValue({ data });
    await expect(getCustomerCards()).rejects.toThrow();
  });
});

describe("received contact API", () => {
  const lead = { id: 1, name: "Test", phone: "123", email: null, message: null, source: null, created_at: "2026-12-24T00:00:00Z", card: null };
  const page = { data: [lead], total: 1, current_page: 1, last_page: 1, per_page: 15 };
  it("preserves pagination and search", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: page });
    expect(await getContactLeads(1, " Test ")).toEqual(page);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/dashboard/leads", { params: { page: 1, search: "Test" }, signal: undefined });
  });
  it("omits empty search", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: page });
    await getContactLeads(1, "");
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/dashboard/leads", { params: { page: 1 }, signal: undefined });
  });
  it.each([0, -1, 1.5])("rejects invalid pagination %s", async value => {
    await expect(getContactLeads(value, "")).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it.each([null, [], { ...page, data: [null] }, { ...page, total: -1 }, { ...page, data: [lead, lead] }, { ...page, last_page: "1" }].map(data => [data]))("rejects malformed lead response %#", async data => {
    vi.mocked(api.get).mockResolvedValue({ data });
    await expect(getContactLeads(1, "")).rejects.toThrow();
  });
  it("deletes the selected lead and checks acknowledgement", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { ok: true } });
    await expect(deleteContactLead(1)).resolves.toBeUndefined();
    expect(api.delete).toHaveBeenCalledExactlyOnceWith("/dashboard/leads/1");
  });
  it("rejects missing delete acknowledgement", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: {} });
    await expect(deleteContactLead(1)).rejects.toThrow();
  });
  it("rejects an invalid deletion ID", async () => {
    await expect(deleteContactLead(0)).rejects.toThrow();
    expect(api.delete).not.toHaveBeenCalled();
  });
});

describe("public inquiry API", () => {
  const payload = { full_name: "Test", email: "test@example.com", phone: "123", message: "Inquiry" };
  it("sends public inquiries without attaching a session token", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { ok: true, id: 1 } });
    expect(await sendPublicInquiry(payload)).toEqual({ ok: true, id: 1 });
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/public/inquiries", expect.objectContaining(payload), { headers: { Authorization: false } });
  });
  it.each([null, {}, { ok: true }, { ok: true, id: 0 }, { ok: "true", id: 1 }])("rejects false success %#", async data => {
    vi.mocked(api.post).mockResolvedValue({ data });
    await expect(sendPublicInquiry(payload)).rejects.toThrow();
  });
  it("normalizes an unsafe explicit failure message", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { ok: false, message: "<html>secret</html>" } });
    expect(await sendPublicInquiry(payload)).toEqual({ ok: false, message: "Не успяхме да изпратим запитването." });
  });
});
