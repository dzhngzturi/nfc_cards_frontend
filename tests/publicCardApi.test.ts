import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { getPublicCard, isUnavailableCard, postCardEvent, submitPublicLead } from "../src/api/publicCards";

vi.mock("../src/api/client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
const uid = "CARD-1";
const raw = { card: { uid }, profile: { full_name: "Customer", mode: "exchange" } };
const lead = { name: "Test", phone: "0881234567", email: "", message: "", consent: true };
const signal = new AbortController().signal;
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: raw });
  vi.mocked(api.post).mockResolvedValue({ data: { ok: true } });
});
describe("anonymous public card API", () => {
  it("loads without sending an authenticated token", async () => {
    expect((await getPublicCard(uid, signal)).profile.mode).toBe("exchange");
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/public/cards/CARD-1", { headers: { Authorization: false }, timeout: 15_000, signal });
  });
  it("rejects invalid paths before requests", async () => {
    await expect(getPublicCard("../private")).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("rejects invalid response instead of reporting a successful view", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { card: { uid: "other" }, profile: raw.profile } });
    await expect(getPublicCard(uid)).rejects.toThrow();
  });
  it("posts validated lead using anonymous headers", async () => {
    await submitPublicLead(uid, lead, signal);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/public/cards/CARD-1/lead", { name: "Test", phone: "0881234567", email: null, message: null }, { headers: { Authorization: false }, timeout: 20_000, signal });
  });
  it("never submits without consent", async () => {
    await expect(submitPublicLead(uid, { ...lead, consent: false })).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it.each([null, {}, { ok: false }, { ok: "true" }])("requires confirmed success %#", async data => {
    vi.mocked(api.post).mockResolvedValue({ data });
    await expect(submitPublicLead(uid, lead)).rejects.toThrow();
  });
  it("propagates a failed submission", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("network"));
    await expect(submitPublicLead(uid, lead)).rejects.toThrow("network");
  });
  it.each([403, 404, 410])("recognizes inaccessible response %s", status => expect(isUnavailableCard({ response: { status } })).toBe(true));
  it.each([undefined, 422, 429, 500, 503])("does not mistake transient or other errors for missing cards %s", status => expect(isUnavailableCard({ response: { status } })).toBe(false));
  it("sends analytics anonymously with a short timeout", async () => {
    await postCardEvent(uid, { event: "view" });
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/public/cards/CARD-1/events", { event: "view" }, { headers: { Authorization: false }, timeout: 5_000 });
  });
});
