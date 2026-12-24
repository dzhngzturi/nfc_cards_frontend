import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { optimizeImage } from "../src/utils/imageOptimization";
import {
  getAdminCategories, getAdminProduct, getAdminProducts, getAdminVariants, getProductCategoryOptions,
  reorderAdminCategories, reorderAdminProducts, reorderAdminVariants, saveAdminCategory, saveAdminVariant,
  setAdminCategoryActive, uploadCatalogImage, assertAdminProductResponse,
} from "../src/api/adminCatalog";
import { getApiValidationErrorMessage } from "../src/api/errors";
import { CatalogValidationError } from "../src/features/catalog/validation";

vi.mock("../src/api/client", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
vi.mock("../src/utils/imageOptimization", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/utils/imageOptimization")>(),
  optimizeImage: vi.fn(),
}));

const variant = { id: 20, product_id: 10, name: "Variant", slug: "variant", is_active: true, is_custom_design: false, price_cents: 100, images: { back: null }, sort_order: 0, meta: null };
const product = { id: 10, name: "Product", slug: "product", type: "single_card", is_active: true, category_id: null, category: null, price_cents: 100, description: null, variants: [variant], sort_order: 0 };
const category = { id: 3, name: "Cards", slug: "cards", image_url: null, description: null, is_active: true, sort_order: 0 };
const file = new File(["source"], "card.png", { type: "image/png" });
const optimized = new File(["webp"], "card.webp", { type: "image/webp" });
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.post).mockResolvedValue({ data: { id: 1 } });
  vi.mocked(api.put).mockResolvedValue({ data: { id: 1 } });
  vi.mocked(optimizeImage).mockResolvedValue(optimized);
});

describe("catalog API response validation", () => {
  it("accepts permission-scoped lookup response", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ id: 3, name: "Cards" }] });
    expect(await getProductCategoryOptions()).toEqual([{ id: 3, name: "Cards" }]);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/admin/products/category-options");
  });
  it("accepts valid product, variant and category lists", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [product] });
    expect(await getAdminProducts()).toEqual([product]);
    vi.mocked(api.get).mockResolvedValue({ data: [variant] });
    expect(await getAdminVariants(10)).toEqual([variant]);
    vi.mocked(api.get).mockResolvedValue({ data: [category] });
    expect(await getAdminCategories()).toEqual([category]);
  });
  it.each([null, {}, [null], [{ id: 1 }], [product, product]].map(value => [value]))("rejects malformed product list %#", async data => {
    vi.mocked(api.get).mockResolvedValue({ data });
    await expect(getAdminProducts()).rejects.toThrow();
  });
  it("rejects a mismatched product identity", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: product });
    await expect(getAdminProduct(11)).rejects.toThrow();
  });
  it("accepts a matching product identity", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: product });
    expect(await getAdminProduct(10)).toEqual(product);
  });
  it("rejects a foreign variant", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [variant] });
    await expect(getAdminVariants(11)).rejects.toThrow();
  });
  it("handles the empty Laravel image array", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ ...variant, images: [] }] });
    expect(await getAdminVariants(10)).toEqual([{ ...variant, images: [] }]);
  });
  it("rejects malformed image types in returned variants", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ ...variant, images: { front: 5 } }] });
    await expect(getAdminVariants(10)).rejects.toThrow();
  });
  it("rejects invalid save responses before the editor navigates or restores a form", () => {
    expect(() => assertAdminProductResponse({ id: 1 })).toThrow();
    expect(() => assertAdminProductResponse(product, 11)).toThrow();
    assertAdminProductResponse(product, 10);
  });
});

describe("catalog API request validation", () => {
  it("sends a status-only category update", async () => {
    await setAdminCategoryActive(3, false);
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/admin/categories/3", { is_active: false });
  });
  it("blocks invalid category references", async () => {
    await expect(saveAdminCategory({ name: "Cards", image_url: "data:image/png;base64,a" })).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("accepts an explicit null side in variant image payload", async () => {
    const payload = { name: "Card", slug: "card", price_cents: 100, images: { front: null, back: "/storage/products/a.webp" } };
    await saveAdminVariant(10, payload);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/products/10/variants", payload);
  });
  it("blocks malformed images before variant request", async () => {
    await expect(saveAdminVariant(10, { name: "Card", price_cents: 100, images: { front: "" } })).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it.each([[], [0], [1, 1], [1, 1.5]].map(value => [value]))("blocks invalid reorder arrays %#", async ids => {
    await expect(reorderAdminCategories(ids)).rejects.toThrow();
    await expect(reorderAdminProducts(ids)).rejects.toThrow();
    await expect(reorderAdminVariants(10, ids)).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("uses existing complete-list endpoints", async () => {
    await reorderAdminCategories([3, 2]);
    expect(api.post).toHaveBeenCalledWith("/admin/categories/reorder", { ids: [3, 2] });
    await reorderAdminProducts([10, 11]);
    expect(api.post).toHaveBeenCalledWith("/admin/products/reorder", { ids: [10, 11] });
    await reorderAdminVariants(10, [21, 20]);
    expect(api.post).toHaveBeenCalledWith("/admin/products/10/variants/reorder", { ids: [21, 20] });
  });
  it("does not suppress a backend reorder conflict", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("conflict"));
    await expect(reorderAdminProducts([10, 11])).rejects.toThrow("conflict");
  });
  it("uses local catalog validation messages", () => expect(getApiValidationErrorMessage(new CatalogValidationError("Невалидна снимка."), "fallback")).toBe("Невалидна снимка."));
});

describe("catalog image uploads", () => {
  it.each(["category", "product"] as const)("optimizes and uploads only WebP with the right purpose: %s", async purpose => {
    const url = purpose === "category" ? "/storage/categories/a.webp" : "/storage/products/a.webp";
    vi.mocked(api.post).mockResolvedValue({ data: { url, type: "image", mime: "image/webp" } });
    expect(await uploadCatalogImage(file, purpose)).toBe(url);
    expect(optimizeImage).toHaveBeenCalledExactlyOnceWith(file, purpose);
    const body = vi.mocked(api.post).mock.calls[0][1] as FormData;
    expect(body.get("purpose")).toBe(purpose);
    expect((body.get("file") as File).type).toBe("image/webp");
  });
  it.each([
    new File(["png"], "bad.png", { type: "image/png" }),
    new File([], "empty.webp", { type: "image/webp" }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.webp", { type: "image/webp" }),
  ])("rejects invalid optimizer result %#", async invalid => {
    vi.mocked(optimizeImage).mockResolvedValue(invalid);
    await expect(uploadCatalogImage(file, "product")).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("does not accept an invalid successful media response", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { url: "/storage/categories/a.webp", type: "image", mime: "image/webp" } });
    await expect(uploadCatalogImage(file, "product")).rejects.toThrow();
  });
});
