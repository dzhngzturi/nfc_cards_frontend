
import api from "./client";
import { assertValidMoneyCents } from "../utils/money";
import type { Product, Variant } from "./products";
import { optimizeImage } from "@/utils/imageOptimization";
export type ProductCategoryOption = { id: number; name: string };

export async function getProductCategoryOptions(): Promise<ProductCategoryOption[]> {
    const { data } = await api.get<ProductCategoryOption[]>("/admin/products/category-options");
    return data;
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
    const { data } = await api.get<AdminCategory[]>("/admin/categories");
    return data;
}

export async function saveAdminCategory(
    payload: CategoryInput,
    id?: number,
): Promise<AdminCategory> {
    const { data } = id
        ? await api.put<AdminCategory>(`/admin/categories/${id}`, payload)
        : await api.post<AdminCategory>("/admin/categories", payload);

    return data;
}

export async function deleteAdminCategory(id: number): Promise<void> {
    await api.delete(`/admin/categories/${id}`);
}

export async function reorderAdminCategories(
    ids: number[],
): Promise<void> {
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
    const { data } = await api.get<AdminProduct[]>("/admin/products");
    return data;
}

export async function getAdminProduct(id: number): Promise<AdminProduct> {
    const { data } = await api.get<AdminProduct>(`/admin/products/${id}`);
    return data;
}

export async function saveAdminProduct(
    payload: ProductInput,
    id?: number,
): Promise<AdminProduct> {
    assertValidMoneyCents(payload.price_cents);
    const { data } = id
        ? await api.put<AdminProduct>(`/admin/products/${id}`, payload)
        : await api.post<AdminProduct>("/admin/products", payload);

    return data;
}

// Updating only visibility avoids overwriting a price from a stale list.
export async function activateAdminProduct(id: number): Promise<void> {
    await api.patch(`/admin/products/${id}`, { is_active: true });
}

export async function deactivateAdminProduct(id: number): Promise<void> {
    await api.delete(`/admin/products/${id}`);
}

export async function reorderAdminProducts(
    ids: number[],
): Promise<void> {
    await api.post("/admin/products/reorder", { ids });
}

// VARIANTS

export type AdminVariant = Variant & {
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
    images?: {
        front: string;
        back: string;
    } | null;
    meta?: Record<string, unknown> | null;
};

export async function getAdminVariants(
    productId: number,
): Promise<AdminVariant[]> {
    const { data } = await api.get<AdminVariant[]>(
        `/admin/products/${productId}/variants`,
    );
    return data;
}

export async function saveAdminVariant(
    productId: number,
    payload: VariantInput,
    variantId?: number,
): Promise<AdminVariant> {
    assertValidMoneyCents(payload.price_cents);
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
    await api.delete(
        `/admin/products/${productId}/variants/${variantId}`,
    );
}

export async function reorderAdminVariants(
    productId: number,
    ids: number[],
): Promise<void> {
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
    const optimizedFile = await optimizeImage(file, purpose);

    const formData = new FormData();

    formData.append("file", optimizedFile);
    formData.append("purpose", purpose);

    const { data } = await api.post<{ url: string }>(
        "/admin/site/media",
        formData,
    );

    return data.url;
}


