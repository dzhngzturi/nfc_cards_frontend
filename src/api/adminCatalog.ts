
import api from "./client";
import { assertValidMoneyCents } from "../utils/money";
import type { Product, Variant } from "./products";
import { IMAGE_OPTIMIZATION_CONFIG, optimizeImage } from "../utils/imageOptimization";
import {
    assertCatalogId, assertCatalogImages, assertCatalogReference, assertOrderedIds,
    CatalogValidationError, isCatalogId, parseCatalogUpload, type CatalogImages,
} from "../features/catalog/validation";
export type ProductCategoryOption = { id: number; name: string };

function invalidCatalogResponse(): never {
    throw new CatalogValidationError("Сървърът върна невалидни данни за каталога.");
}
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function catalogList<T>(value: unknown, isItem: (item: unknown) => item is T & { id: number }): T[] {
    if (!Array.isArray(value) || !Array.from(value).every(isItem) ||
        new Set(value.map(item => item.id)).size !== value.length) invalidCatalogResponse();
    return value as T[];
}
// Keep the checked record shape for the nested category/product/variant guards.
function isCategoryOption(value: unknown): value is ProductCategoryOption & Record<string, unknown> {
    return isRecord(value) && isCatalogId(value.id) && typeof value.name === "string";
}
function isCategory(value: unknown): value is AdminCategory {
    return isCategoryOption(value) && typeof value.slug === "string" &&
        typeof value.is_active === "boolean" &&
        (value.image_url == null || typeof value.image_url === "string") &&
        (value.description == null || typeof value.description === "string");
}
function isVariant(value: unknown): value is AdminVariant {
    if (!isCategoryOption(value) || !isCatalogId(value.product_id) ||
        typeof value.slug !== "string" || typeof value.is_active !== "boolean" ||
        typeof value.is_custom_design !== "boolean") return false;
    const images = value.images;
    // Laravel serializes empty JSON objects as []; tolerate that legacy
    // representation, but never let non-string sides reach the editor.
    return images == null || (Array.isArray(images) && images.length === 0) ||
        (isRecord(images) && (images.front == null || typeof images.front === "string") &&
            (images.back == null || typeof images.back === "string"));
}
function isProduct(value: unknown): value is AdminProduct {
    if (!isCategoryOption(value) ||
        typeof value.slug !== "string" || typeof value.type !== "string" ||
        typeof value.is_active !== "boolean" ||
        (value.category_id !== null && !isCatalogId(value.category_id)) ||
        (value.description != null && typeof value.description !== "string") ||
        (value.category != null && !isCategoryOption(value.category)) ||
        !Array.isArray(value.variants)) return false;

    const variants: unknown[] = value.variants;
    const ids = new Set<number>();
    for (const variant of variants) {
        if (!isVariant(variant) || variant.product_id !== value.id || ids.has(variant.id)) return false;
        ids.add(variant.id);
    }
    return true;
}
export function assertAdminProductResponse(value: unknown, expectedId?: number): asserts value is AdminProduct {
    if (!isProduct(value) || (expectedId !== undefined && value.id !== expectedId)) invalidCatalogResponse();
}

export async function getProductCategoryOptions(): Promise<ProductCategoryOption[]> {
    const { data } = await api.get<unknown>("/admin/products/category-options");
    return catalogList<ProductCategoryOption>(data, isCategoryOption);
}

// CATEGORIES

export type AdminCategory = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    sort_order: number;
    is_active: boolean;
    products_count?: number;
};

export type CategoryInput = {
    name: string;
    slug?: string;
    description?: string | null;
    image_url?: string | null;
    sort_order?: number;
    is_active?: boolean;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
    const { data } = await api.get<unknown>("/admin/categories");
    return catalogList<AdminCategory>(data, isCategory);
}

export async function saveAdminCategory(
    payload: CategoryInput,
    id?: number,
): Promise<AdminCategory> {
    if (id !== undefined) assertCatalogId(id);
    assertCatalogReference(payload.image_url);
    const { data } = id
        ? await api.put<AdminCategory>(`/admin/categories/${id}`, payload)
        : await api.post<AdminCategory>("/admin/categories", payload);

    return data;
}

export async function setAdminCategoryActive(id: number, is_active: boolean): Promise<void> {
    assertCatalogId(id);
    await api.put(`/admin/categories/${id}`, { is_active });
}

export async function deleteAdminCategory(id: number): Promise<void> {
    assertCatalogId(id);
    await api.delete(`/admin/categories/${id}`);
}

export async function reorderAdminCategories(
    ids: number[],
): Promise<void> {
    assertOrderedIds(ids);
    await api.post("/admin/categories/reorder", { ids });
}

// PRODUCTS

export type AdminProduct = Omit<Product, "variants"> & {
    price_cents: number;
    sort_order: number;
    is_active: boolean;
    variants: AdminVariant[];
};

export type ProductInput = {
    name: string;
    slug?: string;
    description?: string | null;
    price_cents: number;
    type: string;
    category_id?: number | null;
    sort_order?: number;
    is_active?: boolean;
};

export async function getAdminProducts(): Promise<AdminProduct[]> {
    const { data } = await api.get<unknown>("/admin/products");
    return catalogList<AdminProduct>(data, isProduct);
}

export async function getAdminProduct(id: number): Promise<AdminProduct> {
    assertCatalogId(id);
    const { data } = await api.get<unknown>(`/admin/products/${id}`);
    assertAdminProductResponse(data, id);
    return data;
}

export async function saveAdminProduct(
    payload: ProductInput,
    id?: number,
): Promise<AdminProduct> {
    assertValidMoneyCents(payload.price_cents);
    if (id !== undefined) assertCatalogId(id);
    if (payload.category_id != null) assertCatalogId(payload.category_id);
    const { data } = id
        ? await api.put<AdminProduct>(`/admin/products/${id}`, payload)
        : await api.post<AdminProduct>("/admin/products", payload);

    return data;
}

// Updating only visibility avoids overwriting a price from a stale list.
export async function activateAdminProduct(id: number): Promise<void> {
    assertCatalogId(id);
    await api.patch(`/admin/products/${id}`, { is_active: true });
}

export async function deactivateAdminProduct(id: number): Promise<void> {
    assertCatalogId(id);
    await api.delete(`/admin/products/${id}`);
}

export async function reorderAdminProducts(
    ids: number[],
): Promise<void> {
    assertOrderedIds(ids);
    await api.post("/admin/products/reorder", { ids });
}

// VARIANTS

export type AdminVariant = Omit<Variant, "images"> & {
    images: CatalogImages | null;
    product_id: number;
    sort_order: number;
    is_active: boolean;
    meta: Record<string, unknown> | null;
};

export type VariantInput = {
    name: string;
    slug?: string;
    price_cents: number;
    sort_order?: number;
    is_active?: boolean;
    is_custom_design?: boolean;
    images?: CatalogImages | null;
    meta?: Record<string, unknown> | null;
};

export async function getAdminVariants(
    productId: number,
): Promise<AdminVariant[]> {
    assertCatalogId(productId);
    const { data } = await api.get<unknown>(
        `/admin/products/${productId}/variants`,
    );
    const variants = catalogList<AdminVariant>(data, isVariant);
    if (variants.some(variant => variant.product_id !== productId)) invalidCatalogResponse();
    return variants;
}

export async function saveAdminVariant(
    productId: number,
    payload: VariantInput,
    variantId?: number,
): Promise<AdminVariant> {
    assertValidMoneyCents(payload.price_cents);
    assertCatalogId(productId);
    if (variantId !== undefined) assertCatalogId(variantId);
    assertCatalogImages(payload.images);
    const url = `/admin/products/${productId}/variants`;

    const { data } = variantId
        ? await api.put<AdminVariant>(`${url}/${variantId}`, payload)
        : await api.post<AdminVariant>(url, payload);

    return data;
}

export async function deactivateAdminVariant(
    productId: number,
    variantId: number,
): Promise<void> {
    assertCatalogId(productId);
    assertCatalogId(variantId);
    await api.delete(
        `/admin/products/${productId}/variants/${variantId}`,
    );
}

export async function reorderAdminVariants(
    productId: number,
    ids: number[],
): Promise<void> {
    assertCatalogId(productId);
    assertOrderedIds(ids);
    await api.post(
        `/admin/products/${productId}/variants/reorder`,
        { ids },
    );
}

// MEDIA UPLOADS

export type CatalogMediaPurpose = "category" | "product";

export async function uploadCatalogImage(
    file: File,
    purpose: CatalogMediaPurpose,
): Promise<string> {
    if (purpose !== "category" && purpose !== "product") {
        throw new CatalogValidationError("Невалидно предназначение на снимката.");
    }
    const optimizedFile = await optimizeImage(file, purpose);
    if (optimizedFile.type !== "image/webp" || optimizedFile.size <= 0 ||
        optimizedFile.size > IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes) {
        throw new CatalogValidationError("Изображението трябва да е WebP с размер до 5 MB.");
    }

    const formData = new FormData();

    formData.append("file", optimizedFile);
    formData.append("purpose", purpose);

    const { data } = await api.post<unknown>(
        "/admin/site/media",
        formData,
    );

    return parseCatalogUpload(data, purpose);
}


