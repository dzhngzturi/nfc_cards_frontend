import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import { fetchProducts, type Product } from "../api/products";

const formatPrice = (cents: number): string =>
  new Intl.NumberFormat("bg-BG", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);

export default function ProductGrid() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const data = await fetchProducts();

        if (active) {
          setProducts(data);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Зареждане на продуктите...
          </p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Продуктите временно не могат да бъдат заредени.
          </p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Все още няма налични продукти.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const variant = product.variants[0];

              return (
                <ProductCard
                  key={product.id}
                  image={
                    variant?.images?.front ||
                    product.category?.image_url ||
                    "/images/products/qr-card.png"
                  }
                  title={
                    variant ? formatPrice(variant.price_cents) : product.name
                  }
                  description={product.name}
                  url={`/product/${product.slug}`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
