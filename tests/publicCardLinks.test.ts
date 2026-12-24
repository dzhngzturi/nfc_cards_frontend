import { describe, expect, it } from "vitest";
import { dialNumber, emailAddress, hasSocialLinks, internationalNumber, mailtoHref, resolveSocialUrl, safeWebUrl } from "../src/features/publicCard/links";
import { socialDisplayValue, socialInputValue, socialSaveValue } from "../src/features/profile/socialDraft";

describe("safe external links", () => {
  it.each([
    ["https://example.com/a?x=1#anchor", "https://example.com/a?x=1#anchor"],
    ["HTTP://example.com", "HTTP://example.com"],
    [" example.com/path ", "https://example.com/path"],
    ["www.example.com", "https://www.example.com"],
  ])("normalizes %s", (raw, expected) => expect(safeWebUrl(raw)).toBe(expected));
  it.each([null, 8, "", "javascript:alert(1)", "data:text/html,test", "file:///test", "//example.com",
    "https:///example.com", "http:example.com", "https://", "https://user:pass@example.com",
    "https://example.com\\evil", "https://exam ple.com", "https://example.com\n/path",
    "ftp://example.com", "example", "https://example.com:invalid",
  ])("rejects malformed or unsafe address %s", raw => expect(safeWebUrl(raw)).toBeNull());
  it("can require an explicit scheme", () => expect(safeWebUrl("example.com", false)).toBeNull());
});

describe("contact actions", () => {
  it.each([
    ["088 123 4567", "0881234567", "+359881234567"],
    ["+359 (88) 123-4567", "+359881234567", "+359881234567"],
    ["00359 88 123 4567", "+359881234567", "+359881234567"],
    ["359881234567", "359881234567", "+359881234567"],
    ["+90 555 123 4567", "+905551234567", "+905551234567"],
  ])("handles %s without changing ordinary domestic calls", (raw, dial, international) => {
    expect(dialNumber(raw)).toBe(dial);
    expect(internationalNumber(raw)).toBe(international);
  });
  it.each(["123", "abc359881234567", "+00359881234567", "0881234567;ext=2", "+35988?1234567", "088\n1234567", "1".repeat(18), "++359881234567"])("rejects invalid phone %s", raw => expect(dialNumber(raw)).toBeNull());
  it("encodes the mailto recipient without headers", () => expect(mailtoHref("a+b@example.com")).toBe("mailto:a%2Bb@example.com"));
  it.each(["test", "a@b", "a@example.com?subject=x", "a@example.com,b@example.com", "a%0a@example.com", "a\n@example.com"])("rejects invalid email %s", raw => expect(emailAddress(raw)).toBeNull());
});

describe("shared editor and public social conversion", () => {
  it.each([
    ["whatsapp", "088 123 4567", "https://wa.me/359881234567"],
    ["whatsapp", "00359881234567", "https://wa.me/359881234567"],
    ["whatsapp", "https://wa.me/0881234567", "https://wa.me/359881234567"],
    ["viber", "088 123 4567", "viber://chat?number=%2B359881234567"],
    ["viber", "viber://chat?number=+359881234567", "viber://chat?number=%2B359881234567"],
    ["viber", "https://invite.viber.com/example123", "https://invite.viber.com/example123"],
    ["telegram", "@customer", "https://t.me/customer"],
    ["snapchat", "customer.name", "https://www.snapchat.com/add/customer.name"],
    ["revolut", "@customer", "https://revolut.me/customer"],
    ["instagram", "instagram.com/customer", "https://instagram.com/customer"],
    ["linkedin", "https://linkedin.com/in/customer", "https://linkedin.com/in/customer"],
    ["facebook", "https://facebook.com/customer", "https://facebook.com/customer"],
    ["tiktok", "https://tiktok.com/@customer", "https://tiktok.com/@customer"],
    ["twitter", "https://x.com/customer", "https://x.com/customer"],
  ])("uses identical URL for %s / %s", (key, value, expected) => {
    expect(resolveSocialUrl(key, value)).toBe(expected);
    expect(socialSaveValue(key, value)).toBe(expected);
    expect(resolveSocialUrl(key, expected)).toBe(expected);
  });
  it.each([
    ["whatsapp", "abc359881234567"], ["whatsapp", "https://wa.me/123"], ["whatsapp", "123.45"],
    ["viber", "viber://evil?number=359881234567"], ["viber", "viber://chat?number=%XX"],
    ["viber", "viber://chat?number=359881234567&extra=1"],
    ["telegram", "javascript:alert(1)"], ["snapchat", "@"], ["revolut", ".."],
    ["instagram", "https://user:pass@example.com"],
  ])("rejects invalid %s / %s", (key, value) => {
    expect(resolveSocialUrl(key, value)).toBeNull();
    expect(() => socialSaveValue(key, value)).toThrow();
  });
  it("preserves deliberate clearing", () => expect(socialSaveValue("viber", "  ")).toBe(""));
  it("hides empty and unknown social entries", () => expect(hasSocialLinks({ facebook: "javascript:alert(1)", unknown: "https://example.com" })).toBe(false));
  it("recognizes a valid social link", () => expect(hasSocialLinks({ viber: "+359881234567" })).toBe(true));
  it("displays previously saved numbers and usernames", () => {
    expect(socialDisplayValue("whatsapp", "https://wa.me/0881234567")).toBe("+359881234567");
    expect(socialDisplayValue("viber", "viber://chat?number=%2B359881234567")).toBe("+359881234567");
    expect(socialDisplayValue("telegram", "https://t.me/customer")).toBe("customer");
  });
  it("does not rewrite user keystrokes or a pasted URL", () => {
    expect(socialInputValue("whatsapp", "+359 ", "https://wa.me/359881234567")).toBe("+359 ");
    expect(socialInputValue("telegram", "https://t.me/new", "https://t.me/customer")).toBe("https://t.me/new");
    expect(socialInputValue("telegram", "https://t.me/customer", "https://t.me/customer")).toBe("customer");
  });
});
