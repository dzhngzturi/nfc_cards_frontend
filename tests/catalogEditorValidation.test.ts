import { describe, expect, it } from "vitest";
import {
  assertCatalogImages, assertCatalogReference, assertOrderedIds, buildVariantImages, canReorderProducts,
  isCatalogId, isSafeCatalogReference, moveCatalogItem, parseCatalogUpload, parseProductRoute,
  optionalCatalogSlug, requiredCatalogText,
} from "../src/features/catalog/validation";

describe("catalog route and identifiers", () => {
  it.each([undefined, "1", "99", "9007199254740991"])("parses canonical route %s", value => {
    expect(parseProductRoute(value)).toBe(value === undefined ? null : Number(value));
  });
  it.each(["", "0", "-1", "1.5", "1e2", "0x10", "01", " 12", "NaN", "9007199254740992", "../1"])("rejects malformed route %s", value => expect(() => parseProductRoute(value)).toThrow());
  it.each([0, -1, 1.5, NaN, Infinity, "1", null, undefined, true, Number.MAX_SAFE_INTEGER + 1])("rejects invalid ID %s", value => expect(isCatalogId(value)).toBe(false));
});

describe("catalog media contract from Laravel", () => {
  it.each([
    "/storage/products/a.webp", "storage/categories/a.webp", "products/файл.webp",
    "https://cdn.example.com/image.webp?size=2#x", "http://localhost:8000/storage/products/a.webp",
    "https://example.com", "/storage/a%20b.webp", "storage/%D1%84.webp", "https://example.com/" + "a".repeat(2028),
  ])("accepts supported address %s", value => expect(isSafeCatalogReference(value)).toBe(true));
  it.each([
    "", "/", "#only", "?only", "//example.com/a.webp", "javascript:alert(1)", "data:image/png;base64,abc",
    "blob:https://example.com/x", "file:///tmp/x", "ftp://example.com/x", "https://", "https:///example.com",
    "https://user:pass@example.com/x", "https://@example.com/x", "https://example.com:invalid/a",
    "storage/../x", "../x", "storage/./x", "storage/a/..", "storage/%2e%2e/x",
    "storage/%252e%252e/x", "https://example.com/a/../x", "https://example.com/%2e%2e/x",
    "/%2fhost/a", "storage/%5csecret", "storage/%00secret", "storage/%250asecret",
    "storage/a b.webp", "storage/a\nb.webp", "storage\\a.webp",
    "storage/" + "a".repeat(2041), "storage/%25252525252e/x",
  ])("rejects unsafe address %#", value => expect(isSafeCatalogReference(value)).toBe(false));
  it.each([null, undefined, 44, {}, true])("rejects non-string URL %s", value => expect(isSafeCatalogReference(value)).toBe(false));
  it("allows explicit null and omission when saving a category", () => {
    assertCatalogReference(null);
    assertCatalogReference(undefined);
    expect(() => assertCatalogReference("")).toThrow();
  });
  it.each([
    ["", "", null],
    ["storage/products/front.webp", "", { front: "storage/products/front.webp", back: null }],
    ["", "storage/products/back.webp", { front: null, back: "storage/products/back.webp" }],
    ["storage/products/front.webp", "storage/products/back.webp", { front: "storage/products/front.webp", back: "storage/products/back.webp" }],
  ])("builds correct nullable image sides %#", (front, back, expected) => {
    expect(buildVariantImages(front as string, back as string)).toEqual(expected);
  });
  it.each([[], true, { front: 123 }, { back: "" }, { front: "../bad" }, { front: "a.webp", other: "b.webp" }].map(value => [value]))("rejects malformed variant images %#", value => expect(() => assertCatalogImages(value)).toThrow());
  it("keeps explicitly supplied single-side entries valid", () => {
    assertCatalogImages({ front: null, back: "/storage/products/back.webp" });
    assertCatalogImages({ front: "/storage/products/front.webp" });
  });
});

describe("upload response contract", () => {
  it.each(["category", "product"] as const)("accepts relative WebP for %s", purpose => {
    const directory = purpose === "category" ? "categories" : "products";
    const url = `/storage/${directory}/image.webp`;
    expect(parseCatalogUpload({ type: "image", mime: "image/webp", url }, purpose)).toBe(url);
  });
  it.each([null, {}, { url: "javascript:alert(1)", type: "image", mime: "image/webp" },
    { url: "/storage/products/a.webp", type: "video", mime: "image/webp" },
    { url: "/storage/products/a.webp", type: "image", mime: "image/png" },
    { url: "/storage/categories/a.webp", type: "image", mime: "image/webp" },
    { url: "/storage/products/a.jpg", type: "image", mime: "image/webp" },
    { url: "https://example.com/a.webp", type: "image", mime: "image/webp" },
  ])("rejects invalid upload response %#", value => expect(() => parseCatalogUpload(value, "product")).toThrow());
});

describe("complete-list ordering", () => {
  const items = [{ id: 1, name: "A" }, { id: 2, name: "B" }, { id: 3, name: "C" }];
  it.each([[], [1, 1], [1, 0], ["1"], [true], [1, 2.5], [Infinity], null, { 0: 1 }].map(value => [value]))("rejects incorrect reorder payload %#", ids => expect(() => assertOrderedIds(ids)).toThrow());
  it("moves an item without mutating or losing membership", () => {
    expect(moveCatalogItem(items, 1, -1)?.map(item => item.id)).toEqual([2, 1, 3]);
    expect(moveCatalogItem(items, 1, 1)?.map(item => item.id)).toEqual([1, 3, 2]);
    expect(items.map(item => item.id)).toEqual([1, 2, 3]);
  });
  it.each([[-1, 1], [0, -1], [2, 1], [3, -1], [1.5, 1]])("ignores invalid move %s/%s", (index, direction) => expect(moveCatalogItem(items, index, direction as -1 | 1)).toBeNull());
  it("rejects duplicate list rows before reordering", () => expect(() => moveCatalogItem([{ id: 1 }, { id: 1 }], 0, 1)).toThrow());
  it.each([["", "", true], [" ", "", true], ["black", "", false], ["", "2", false], ["x", "2", false]])("applies one filter rule %#", (search, category, expected) => expect(canReorderProducts(search as string, category as string)).toBe(expected));
});

describe("text fields", () => {
  it("trims text and preserves Unicode", () => expect(requiredCatalogText("  Категория  ", "име", 255)).toBe("Категория"));
  it("rejects empty or oversized required values", () => {
    expect(() => requiredCatalogText(" ", "име", 255)).toThrow();
    expect(() => requiredCatalogText("x".repeat(256), "име", 255)).toThrow();
  });
  it("allows an omitted slug but not an oversized explicit slug", () => {
    expect(optionalCatalogSlug(" ")).toBe(undefined);
    expect(optionalCatalogSlug(" card ")).toBe("card");
    expect(() => optionalCatalogSlug("x".repeat(256))).toThrow();
  });
});
