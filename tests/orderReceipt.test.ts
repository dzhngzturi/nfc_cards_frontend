import { describe, expect, it } from "vitest";
import { readGuestOrderReceipt, saveGuestOrderReceipt, ORDER_RECEIPT_PREFIX } from "../src/features/commerce/orderReceipt";

const token = "12345678-abcd-4123-a123-123456789abc";
const otherToken = "12345678-abcd-4123-a123-123456789abd";
function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("tab-scoped guest order receipt", () => {
  it("stores only the guest access token under the requested order id", () => {
    const storage = memoryStorage();
    saveGuestOrderReceipt(42, token, storage);
    expect([...storage.values]).toEqual([[ORDER_RECEIPT_PREFIX + 42, token]]);
    expect(readGuestOrderReceipt(42, storage)).toBe(token);
    expect(readGuestOrderReceipt(43, storage)).toBeNull();
    expect(readGuestOrderReceipt(42, memoryStorage())).toBeNull();
  });
  it("keeps separately purchased orders independently accessible", () => {
    const storage = memoryStorage();
    saveGuestOrderReceipt(42, token, storage);
    saveGuestOrderReceipt(43, otherToken, storage);
    expect(readGuestOrderReceipt(42, storage)).toBe(token);
    expect(readGuestOrderReceipt(43, storage)).toBe(otherToken);
  });
  it("allows same-token replay but does not replace a different valid receipt", () => {
    const storage = memoryStorage();
    saveGuestOrderReceipt(42, token, storage);
    saveGuestOrderReceipt(42, token, storage);
    expect(() => saveGuestOrderReceipt(42, otherToken, storage)).toThrow();
    expect(readGuestOrderReceipt(42, storage)).toBe(token);
  });
  it.each([null, "", "invalid", token + "\n", " " + token, "12345678-abcd-1123-a123-123456789abc"])("rejects invalid token %j", (bad) => {
    const storage = memoryStorage();
    expect(() => saveGuestOrderReceipt(42, bad, storage)).toThrow();
    expect(readGuestOrderReceipt(42, storage)).toBeNull();
  });
  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])("rejects invalid receipt id %s", (id) => {
    expect(() => saveGuestOrderReceipt(id, token, memoryStorage())).toThrow();
    expect(() => readGuestOrderReceipt(id, memoryStorage())).toThrow();
  });
  it("does not trust corrupted stored tokens", () => {
    const storage = memoryStorage();
    storage.setItem(ORDER_RECEIPT_PREFIX + 42, "corrupt");
    expect(readGuestOrderReceipt(42, storage)).toBeNull();
  });
  it("throws when storage silently drops the receipt", () => {
    const storage = { getItem: () => null, setItem: () => undefined };
    expect(() => saveGuestOrderReceipt(42, token, storage)).toThrow();
  });
  it("propagates storage exceptions so checkout retains the original attempt", () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(() => saveGuestOrderReceipt(42, token, storage)).toThrow();
  });
});
