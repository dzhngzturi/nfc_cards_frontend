import { describe, expect, it } from "vitest";
import type { AdminProduct, AdminVariant } from "../src/api/adminCatalog";
import { buildProductInput, buildVariantInput, emptyProduct, emptyVariant, loadCatalogEditor, productFormFromServer, variantFormFromServer } from "../src/features/catalog/editor";

const categories = [{ id: 3, name: "Cards" }];
const product: AdminProduct = {
  id: 10, name: "Black Card", slug: "black", description: null, price_cents: 3550, type: "single_card",
  category_id: 3, category: null, is_active: true, sort_order: 0, variants: [],
};
const variant: AdminVariant = {
  id: 20, product_id: 10, name: "Black", slug: "black", price_cents: 3550, is_active: true,
  is_custom_design: false, images: { front: null, back: "/storage/products/back.webp" }, sort_order: 0, meta: null,
};
const readers = () => ({
  categories: async () => categories,
  product: async (id: number) => ({ ...product, id }),
  variants: async (id: number) => [{ ...variant, product_id: id }],
});

describe("catalog editor state and scoped loading", () => {
  it("starts new without reading an old product", async () => {
    const result = await loadCatalogEditor(null, {
      categories: async () => categories,
      product: async () => { throw new Error("unexpected product request"); },
      variants: async () => { throw new Error("unexpected variant request"); },
    });
    expect(result).toEqual({ categories, form: emptyProduct(), variants: [] });
  });
  it("loads the requested product and its variants", async () => {
    const result = await loadCatalogEditor(10, readers());
    expect(result.form).toEqual(productFormFromServer(product));
    expect(result.variants).toEqual([variant]);
  });
  it("rejects a response belonging to a different product", async () => {
    await expect(loadCatalogEditor(11, { ...readers(), product: async () => product })).rejects.toThrow();
  });
  it("rejects foreign variants", async () => {
    await expect(loadCatalogEditor(11, { ...readers(), variants: async () => [variant] })).rejects.toThrow();
  });
  it("rejects duplicate variants", async () => {
    await expect(loadCatalogEditor(10, { ...readers(), variants: async () => [variant, variant] })).rejects.toThrow();
  });
  it.each(["categories", "product", "variants"] as const)("fails the whole edit snapshot when %s cannot load", async key => {
    const failed = { ...readers(), [key]: async () => { throw new Error("load failed"); } };
    await expect(loadCatalogEditor(10, failed)).rejects.toThrow("load failed");
  });
  it("never fills a failed subsequent route from a previously successful load", async () => {
    const old = await loadCatalogEditor(10, readers());
    await expect(loadCatalogEditor(11, { ...readers(), product: async () => { throw new Error("not found"); } })).rejects.toThrow();
    expect(old.form.name).toBe("Black Card");
    const fresh = await loadCatalogEditor(null, readers());
    expect(fresh.form.name).toBe("");
    expect(fresh.variants).toEqual([]);
  });
  it("keeps invalid server money blank, not free", () => {
    expect(productFormFromServer({ ...product, price_cents: -1 }).price).toBe("");
    expect(variantFormFromServer({ ...variant, price_cents: NaN }).price).toBe("");
  });
  it("loads only the present variant side into the form", () => {
    expect(variantFormFromServer(variant).front).toBe("");
    expect(variantFormFromServer(variant).back).toBe("/storage/products/back.webp");
    expect(variantFormFromServer({ ...variant, images: null }).back).toBe("");
  });
});
describe("catalog payloads", () => {
  it("builds product using integer cents and optional slug", () => {
    const payload = buildProductInput({ ...emptyProduct(), name: " Card ", price: "35,55", category_id: "3" }, categories);
    expect(payload).toEqual({ name: "Card", price_cents: 3555, description: null, category_id: 3, type: "single_card", is_active: true });
  });
  it("preserves zero price and uncategorized products", () => {
    expect(buildProductInput({ ...emptyProduct(), name: "Card", price: "0" }, []).price_cents).toBe(0);
    expect(buildProductInput({ ...emptyProduct(), name: "Card", price: "0" }, []).category_id).toBeNull();
  });
  it.each(["0", "03", "3e0", "4", "-3", "3.5", " 3"])("rejects missing or invalid category %s", category_id => {
    expect(() => buildProductInput({ ...emptyProduct(), name: "Card", price: "30", category_id }, categories)).toThrow();
  });
  it.each([{ name: "" }, { type: "" }, { name: "x".repeat(256) }, { type: "x".repeat(101) }, { slug: "x".repeat(256) }, { price: "" }])("rejects malformed product form %#", values => {
    expect(() => buildProductInput({ ...emptyProduct(), name: "Card", price: "30", ...values }, categories)).toThrow();
  });
  it("requires a slug for creation because Laravel does", () => {
    expect(() => buildVariantInput({ ...emptyVariant(), name: "Black", price: "35" }, null)).toThrow();
  });
  it("does not overwrite slug when editing with an empty slug", () => {
    const payload = buildVariantInput({ ...emptyVariant(), name: "Black", price: "35" }, 20);
    expect(payload).toEqual({ name: "Black", price_cents: 3500, is_active: true, is_custom_design: false, images: null });
  });
  it("saves a back-only variant without an empty string placeholder", () => {
    const payload = buildVariantInput({ ...emptyVariant(), slug: "black", name: "Black", price: "35", back: "/storage/products/back.webp" }, null);
    expect(payload).toEqual({ name: "Black", slug: "black", price_cents: 3500, is_active: true, is_custom_design: false, images: { front: null, back: "/storage/products/back.webp" } });
  });
  it("keeps the legitimate empty image pair", () => expect(buildVariantInput({ ...emptyVariant(), name: "Black", slug: "black", price: "35" }, null).images).toBeNull());
  it("rejects unsafe legacy image references rather than persisting them", () => expect(() => buildVariantInput({ ...emptyVariant(), name: "Black", price: "35", front: "javascript:alert(1)" }, 20)).toThrow());
});
