
import api from "./client";

export type ProductCategory = {
    id: number;
    name: string;
    slug: string;
    image_url: string | null;
};

export type Variant = {
    id: number;
    slug: string;
    name: string;
    price_cents: number;
    is_custom_design: boolean;
    images: {
        front: string;
        back: string;
    } | null;
};

export type Product = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    type: string;
    price_cents: number;
    category_id: number | null;
    category: ProductCategory | null;
    variants: Variant[];
};

export type VariantDetails = {
    id: number;
    slug: string;
    name: string;
    price_cents: number;
    is_custom_design: boolean;
    images: {
        front: string;
        back: string;
    } | null;
    product: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
    };
};

export type ProductFilters = {
    type?: string;
    category_id?: number;
};

// PUBLIC PRODUCTS

export async function fetchProducts(
    filters?: ProductFilters
): Promise<Product[]> {
    const res = await api.get<Product[]>("/products", {
        params: filters,
    });

    return res.data;
}

export async function fetchProduct(
    slug: string
): Promise<Product> {
    const res = await api.get<Product>(
        `/products/${encodeURIComponent(slug)}`
    );

    return res.data;
}

export async function fetchVariant(
    id: number
): Promise<VariantDetails> {
    const res = await api.get<VariantDetails>(
        `/variants/${id}`
    );

    return res.data;
}


export type PublicCategory = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
};

export async function fetchCategories(): Promise<PublicCategory[]> {
    const { data } = await api.get<PublicCategory[]>("/categories");
    return data;
}

export async function fetchProductsByCategorySlug(
    slug: string,
): Promise<Product[]> {
    const categories = await fetchCategories();

    const category = categories.find(
        (item) => item.slug === slug,
    );

    if (!category) {
        return [];
    }

    return fetchProducts({
        category_id: category.id,
    });
}
