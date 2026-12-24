import { describe, expect, it } from "vitest";
import {
  cmsText, contentFor, hasPublicSection, parsePublicSections,
  sanitizePublicContent, supportedSections,
} from "../src/features/publicSite/sections";

const row = (key = "qr_card_hero", position = 0, content: unknown = {}) => ({
  key, position, content, title: "Test section", type: "hero", settings: [],
});

describe("public CMS projected responses", () => {
  it("accepts the actual public Laravel projection without admin identity fields", () => {
    expect(parsePublicSections([row()], "qr-digitalcard")).toEqual([
      { key: "qr_card_hero", position: 0, title: "Test section", type: "hero", content: {}, settings: {} },
    ]);
  });
  it("treats an empty public response as a successful empty page", () => {
    expect(parsePublicSections([], "home")).toEqual([]);
  });
  it("uses CMS position and preserves the server's order for equal positions", () => {
    const source = [row("last", 5), row("z_first", 1), row("a_second", 1), row("middle", 3)];
    expect(parsePublicSections(source, "home").map(item => item.key))
      .toEqual(["z_first", "a_second", "middle", "last"]);
    expect(source.map(item => item.key)).toEqual(["last", "z_first", "a_second", "middle"]);
  });
  it("does not render a missing section", () => {
    const sections = parsePublicSections([row("qr_card_cta")], "qr-digitalcard");
    expect(hasPublicSection(sections, "qr_card_hero")).toBe(false);
    expect(contentFor(sections, "qr_card_hero")).toEqual({});
    expect(supportedSections(sections, { qr_card_hero: true })).toEqual([]);
  });
  it("honors legacy explicit visibility and removal fields", () => {
    expect(parsePublicSections([
      { ...row("hidden"), is_active: false },
      { ...row("trashed"), deleted_at: "2026-12-24" },
      { ...row("shown"), is_active: true, page_key: "home", deleted_at: null },
    ], "home").map(item => item.key)).toEqual(["shown"]);
  });
  it("normalizes Laravel empty arrays and nullable settings", () => {
    expect(parsePublicSections([{ ...row("hero", 0, []), settings: null }], "home")[0])
      .toEqual({ key: "hero", position: 0, title: "Test section", type: "hero", content: {}, settings: {} });
  });
  it.each([null, {}, "wrong", 1, { data: [] }])("rejects a non-list response %#", value => {
    expect(() => parsePublicSections(value, "home")).toThrow();
  });
  it.each([
    null, {}, { ...row(), key: "" }, { ...row(), key: "a b" }, { ...row(), key: "A" },
    { ...row(), key: "a".repeat(101) }, { ...row(), title: "" }, { ...row(), title: 1 },
    { ...row(), type: "unknown" }, { ...row(), position: -1 }, { ...row(), position: 0.1 },
    { ...row(), position: "1" }, { ...row(), position: Infinity },
    { ...row(), page_key: "qr-menu" }, { ...row(), is_active: "false" },
    { ...row(), deleted_at: false }, { ...row(), content: null }, { ...row(), content: [1] },
    { ...row(), settings: [1] }, { ...row(), settings: "bad" },
  ])("rejects malformed or wrong-page rows %#", value => {
    expect(() => parsePublicSections([row("valid"), value], "home")).toThrow();
  });
  it("rejects duplicate keys instead of rendering multiple ambiguous sections", () => {
    expect(() => parsePublicSections([row(), row()], "home")).toThrow();
  });
  it("rejects sparse arrays", () => {
    expect(() => parsePublicSections(new Array(1), "home")).toThrow();
  });
  it("uses only own renderer keys in server order", () => {
    const sections = parsePublicSections([row("second", 2), row("constructor", 1), row("first", 0), row("other", 3)], "home");
    expect(supportedSections(sections, { second: true, first: true }).map(item => item.key))
      .toEqual(["first", "second"]);
  });
  it("retrieves a validated section's content", () => {
    const sections = parsePublicSections([row("hero", 0, { heading: "text" })], "home");
    expect(contentFor(sections, "hero")).toEqual({ heading: "text" });
    expect(hasPublicSection(sections, "hero")).toBe(true);
  });
});

describe("public CMS content safety", () => {
  it("keeps legitimate text and empty strings, omits malformed scalars", () => {
    const result = sanitizePublicContent("contact", { heading: "Title", description: "", form_heading: { x: 1 }, email: "hello@example.com", submit_text: 1 });
    expect(result).toEqual({ heading: "Title", description: "", email: "hello@example.com" });
    expect(cmsText(result, "description", "fallback")).toBe("");
    expect(cmsText(result, "form_heading", "fallback")).toBe("fallback");
  });
  it("preserves absent lists and explicit empty lists distinctly", () => {
    expect(sanitizePublicContent("qr_card_faq", {})).toEqual({});
    expect(sanitizePublicContent("qr_card_faq", { items: [] })).toEqual({ items: [] });
    expect(sanitizePublicContent("qr_card_faq", { items: "invalid" })).toEqual({ items: [] });
  });
  it("filters malformed FAQ items before reaching React", () => {
    expect(sanitizePublicContent("qr_card_faq", { items: [null, 1, { q: {}, a: "answer" }, { q: "question", a: "answer" }] }))
      .toEqual({ items: [{ q: "question", a: "answer" }] });
  });
  it("filters malformed review steps", () => {
    expect(sanitizePublicContent("review_steps", { items: [{ n: "01", title: "Title", text: "Text" }, { n: 2, title: "x", text: [] }] }))
      .toEqual({ items: [{ n: "01", title: "Title", text: "Text" }] });
  });
  it("filters non-text badges, highlights, contact bullets and screen points", () => {
    expect(sanitizePublicContent("highlights", { items: ["One", {}, null, "Two"] })).toEqual({ items: ["One", "Two"] });
    expect(sanitizePublicContent("qr_menu_hero", { badges: [2, "One"] })).toEqual({ badges: ["One"] });
    expect(sanitizePublicContent("contact", { bullets: ["One", {}] })).toEqual({ bullets: ["One"] });
    expect(sanitizePublicContent("qr_menu_admin", { screens: [{ image: "/screen.webp", points: ["One", false] }] })).toEqual({ screens: [{ image: "/screen.webp", points: ["One"] }] });
  });
  it("preserves positional solution patches", () => {
    expect(sanitizePublicContent("solutions", { items: [null, { title: "second" }] })).toEqual({ items: [{}, { title: "second" }] });
  });
  it("prevents inherited icon values and prototype fields", () => {
    const raw = JSON.parse('{"__proto__":{"unsafe":true},"constructor":"invalid","items":[{"title":"Test","description":"Text","icon":"constructor"},{"icon":"toString"}]}');
    expect(sanitizePublicContent("benefits", raw)).toEqual({ items: [{ title: "Test", description: "Text" }, {}] });
  });
  it("normalizes nested visual fields", () => {
    expect(sanitizePublicContent("steps", { visual: { heading: "Title", subtitle: {} }, items: [{ title: "Step", desc: "Text", icon: "qr" }] }))
      .toEqual({ visual: { heading: "Title" }, items: [{ title: "Step", desc: "Text", icon: "qr" }] });
  });
  it("normalizes featured products and media references", () => {
    const product = { title: "Product", eyebrow: "One", description: "Text", href: "/products/qr-menu", image: "/asset.webp", video: "javascript:alert(1)", features: ["Safe", {}] };
    expect(sanitizePublicContent("featured_products", { products: [null, {}, product] }))
      .toEqual({ products: [{ title: "Product", eyebrow: "One", description: "Text", href: "/products/qr-menu", image: "/asset.webp", features: ["Safe"] }] });
  });
  it("retains a featured product that uses a video instead of an image", () => {
    const product = { title: "Video", href: "/products/qr-menu", video: "/video.mp4", image: "" };
    expect(sanitizePublicContent("featured_products", { products: [product] }))
      .toEqual({ products: [{ title: "Video", href: "/products/qr-menu", video: "/video.mp4", image: "", eyebrow: "", description: "", features: [] }] });
  });
  it("normalizes QR demo dishes and features", () => {
    expect(sanitizePublicContent("qr_menu_demo", { dishes: [null, { name: "Dish", image: "data:text/html,test" }], features: [{ title: "Title", text: "Text" }] }))
      .toEqual({ dishes: [{ name: "Dish" }], features: [{ title: "Title", text: "Text" }] });
  });
  it("preserves valid catalog limits and normalizes IDs", () => {
    expect(sanitizePublicContent("home_catalog", { limit: 6, variant_ids: [1, "2", 1, -3, true, {}, "abc"] }))
      .toEqual({ limit: 6, variant_ids: [1, 2] });
  });
  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,test", "vbscript:test", "blob:test", "//outside.test", "/\\outside.test", " https://test.example", "https://user:pass@example.com", "https://", "https://example.com/\n"])("rejects unsafe CMS links and media %#", value => {
    expect(sanitizePublicContent("qr_card_hero", { image_url: value, button_url: value })).toEqual({});
  });
  it.each(["#contact", "/", "/products/qr-menu", "https://example.com/menu", "mailto:hello@example.com", "tel:+359123"])("preserves supported navigation %#", value => {
    expect(sanitizePublicContent("qr_card_hero", { button_url: value })).toEqual({ button_url: value });
  });
  it.each(["/storage/site-media/image.webp", "storage/site-media/image.webp", "https://example.com/image.webp", "/video.mp4"])("preserves supported media %#", value => {
    expect(sanitizePublicContent("qr_card_hero", { image_url: value })).toEqual({ image_url: value });
  });
  it("does not mutate the source CMS content", () => {
    const input = { items: [{ q: "Question", a: "Answer" }] };
    const output = sanitizePublicContent("qr_card_faq", input);
    expect(output).toEqual(input);
    expect(output).not.toBe(input);
    expect(output.items).not.toBe(input.items);
  });
});
