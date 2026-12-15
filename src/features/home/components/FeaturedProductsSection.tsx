import { resolveAssetUrl } from "@/utils/assetUrl";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

type FeaturedProduct = {
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  image: string;
  video?: string;
  features: string[];
};

type FeaturedContent = {
  eyebrow?: string;
  title?: string;
  products?: FeaturedProduct[];
  primary_button?: string;
  secondary_button?: string;
  secondary_href?: string;
};

export default function FeaturedProductsSection({
  content,
}: {
  content?: FeaturedContent;
}) {
  const [active, setActive] = useState(0);

  const products: FeaturedProduct[] = Array.isArray(content?.products)
    ? content.products
    : [];

  if (active !== 0 && active >= products.length) {
    setActive(0);
  }

  const product = products[active];

  if (!product) return null;

  return (
    <section
      aria-labelledby="featured-title"
      className="bg-[#f7f7f5] px-5 py-16 md:px-10 md:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <p className="mb-3 text-center text-xs font-extrabold uppercase tracking-[.24em] text-[#e86413]">
          {content?.eyebrow ?? "Избрано за теб"}
        </p>

        <h2
          id="featured-title"
          className="text-center text-4xl font-black tracking-tight text-neutral-950 md:text-5xl"
        >
          {content?.title ?? "Популярни продукти"}
        </h2>

        <div
          role="group"
          aria-label="Избери продукт"
          className="mt-9 flex flex-wrap justify-center gap-3"
        >
          {products.map((item, index) => (
            <button
              key={`${item.href}-${index}`}
              type="button"
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              className={`rounded-full border px-5 py-3 text-sm font-bold transition ${
                active === index
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-950"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="overflow-hidden rounded-[28px] bg-white p-6 shadow-sm md:p-10">
            {product.video ? (
              <video
                key={product.video}
                src={resolveAssetUrl(product.video)}
                poster={resolveAssetUrl(product.image)}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={product.title}
                className="mx-auto aspect-square w-full max-w-[480px] object-contain"
              />
            ) : (
              <img
                key={product.image}
                src={resolveAssetUrl(product.image)}
                alt={product.title}
                loading="lazy"
                className="mx-auto aspect-square w-full max-w-[480px] object-contain"
              />
            )}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#e86413]">
              {product.eyebrow}
            </p>

            <h3 className="mt-4 text-3xl font-black text-neutral-950 md:text-5xl">
              {product.title}
            </h3>

            <p className="mt-6 max-w-xl text-lg leading-8 text-neutral-600">
              {product.description}
            </p>

            <ul className="mt-8 space-y-4">
              {(product.features ?? []).map((feature, index) => (
                <li
                  key={`${index}-${feature}`}
                  className="flex items-start gap-3 text-neutral-700"
                >
                  <Check size={20} className="mt-0.5 shrink-0 text-[#e86413]" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to={product.href}
                className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-7 py-4 text-sm font-bold text-white hover:bg-neutral-800"
              >
                {content?.primary_button ?? "Разгледай продукта"}
                <ArrowRight size={17} />
              </Link>

              <Link
                to={content?.secondary_href ?? "/contact"}
                className="inline-flex items-center rounded-full border border-neutral-300 bg-white px-7 py-4 text-sm font-bold text-neutral-950 hover:border-neutral-950"
              >
                {content?.secondary_button ?? "Поискай оферта"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
