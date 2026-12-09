import { useEffect, useState } from "react";
import {
    fetchProducts,
    type Product,
    type ProductFilters,
} from "@/api/products";

type ProductsState = {
    key: string;
    products: Product[];
    error: boolean;
};

export function useProducts(filters?: ProductFilters) {
    const type = filters?.type;
    const categoryId = filters?.category_id;
    const key = JSON.stringify([type, categoryId]);

    const [state, setState] = useState<ProductsState | null>(null);

    useEffect(() => {
        let active = true;

        fetchProducts({
            type,
            category_id: categoryId,
        })
            .then((data) => {
                if (active) {
                    setState({
                        key,
                        products: Array.isArray(data) ? data : [],
                        error: false,
                    });
                }
            })
            .catch(() => {
                if (active) {
                    setState({
                        key,
                        products: [],
                        error: true,
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [type, categoryId, key]);

    const loading = state?.key !== key;

    return {
        products: loading ? [] : state.products,
        loading,
        error: loading ? false : state.error,
    };
}