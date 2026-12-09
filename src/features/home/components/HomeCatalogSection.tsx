import { Link } from "react-router-dom";
import { ArrowRight, CreditCard } from "lucide-react";
import type { Product, Variant } from "../../../api/products";
import { formatEURFromCents } from "../../../utils/formatPrice";
import { resolveAssetUrl } from "../../../utils/assetUrl";

type HomeCatalogContent = {
  eyebrow?: string;
  heading?: string;
  description?: string;
  button_text?: string;
  button_url?: string;
  limit?: number | string;
  variant_ids?: number[];
};

type CatalogItem = {
  product: Product;
  variant: Variant;
};

type HomeCatalogSectionProps = {
  content?: HomeCatalogContent;
  products: Product[];
  error?: boolean;
};

export default function HomeCatalogSection({
  content,
  products,
  error = false,
}: HomeCatalogSectionProps) {
  const variants: CatalogItem[] = products.flatMap((product) =>
    (product.variants || []).map((variant) => ({
      product,
      variant,
    })),
  );

  const ids = Array.isArray(content?.variant_ids)
    ? content.variant_ids
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0)
    : [];

  const byId = new Map(variants.map((item) => [item.variant.id, item]));

  const ordered =
    ids.length > 0
      ? ids
          .map((id) => byId.get(id))
          .filter((item): item is CatalogItem => item !== undefined)
      : variants;

  const requestedLimit = Number(content?.limit ?? 4);

  const limit =
    Number.isFinite(requestedLimit) && requestedLimit >= 1
      ? Math.min(24, Math.floor(requestedLimit))
      : 4;

  const shown = ordered.slice(0, limit);

  return (
    <section
      id="home-products"
      className="bg-[#fafaf9] px-5 py-16 md:px-10 md:py-24"
      aria-labelledby="home-catalog-heading"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[.24em] text-[#e86413]">
              {content?.eyebrow ?? "NFC КОЛЕКЦИЯ"}
            </p>

            <h2
              id="home-catalog-heading"
              className="text-3xl font-black tracking-tight text-neutral-950 md:text-5xl"
            >
              {content?.heading ?? "Колекция NFC карти."}
            </h2>

            <p className="mt-3 max-w-2xl text-neutral-600">
              {content?.description ??
                "Разгледай наличните модели, цветове и цени. Избери карта, която подхожда на твоя стил."}
            </p>
          </div>

          <Link
            to={content?.button_url ?? "/products/qr-digitalcard"}
            className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-5 py-3 text-sm font-bold text-neutral-950 hover:bg-neutral-50"
          >
            {content?.button_text ?? "Всички модели"}
            <ArrowRight size={16} />
          </Link>
        </div>

        {error ? (
          <p role="alert" className="mt-6 text-sm text-neutral-500">
            В момента не можем да заредим каталога.
          </p>
        ) : shown.length === 0 ? (
          <p className="mt-6 text-sm text-neutral-500">
            Все още няма налични модели за показване.
          </p>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map(({ product, variant }) => {
              const image = resolveAssetUrl(variant.images?.front);

              return (
                <Link
                  key={variant.id}
                  to={`/product/${product.slug}`}
                  className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:shadow-lg"
                >
                  <div className="flex aspect-[1.4] items-center justify-center overflow-hidden bg-[#f5f6f4]">
                    {image ? (
                      <img
                        src={image}
                        alt={`${product.name} — ${variant.name}`}
                        loading="lazy"
                        className="h-full w-full object-contain transition group-hover:scale-[1.04]"
                      />
                    ) : (
                      <CreditCard className="text-neutral-400" size={54} />
                    )}
                  </div>

                  <div className="p-5">
                    <h4 className="font-bold text-neutral-950">
                      {product.name}
                    </h4>

                    <p className="mt-1 text-sm text-neutral-500">
                      {variant.name}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <strong className="text-lg text-neutral-950">
                        {formatEURFromCents(variant.price_cents)}
                      </strong>

                      <ArrowRight size={18} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
