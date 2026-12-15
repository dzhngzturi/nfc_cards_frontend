import { resolveAssetUrl } from "@/utils/assetUrl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { homeSolutions } from "../data/solutions";

export default function SolutionsSection({
  content = {},
}: {
  content?: Record<string, unknown>;
}) {
  const val = (key: string, fallback: string) =>
    typeof content[key] === "string" ? (content[key] as string) : fallback;
  const items = Array.isArray(content.items)
    ? homeSolutions.map((defaultItem, i) => {
        const patch = content.items as Record<string, unknown>[];
        const item = patch[i];
        return item && typeof item === "object"
          ? {
              ...defaultItem,
              ...Object.fromEntries(
                Object.entries(item).filter(([, v]) => typeof v === "string"),
              ),
            }
          : defaultItem;
      })
    : homeSolutions;
  return (
    <section
      id="solutions"
      aria-labelledby="solutions-heading"
      className="bg-white px-5 py-16 md:px-10 md:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.24em] text-[#e86413]">
              {val("eyebrow", "Разгледай категориите")}
            </p>
            <h2
              id="solutions-heading"
              className="mt-3 text-4xl font-black tracking-tight text-neutral-950 md:text-5xl"
            >
              {val("heading", "Избери своето решение.")}
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-7 text-neutral-500">
            {val(
              "description",
              "Три начина да представиш бизнеса си по-модерно.",
            )}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {items.map((item, index) => (
            <Link
              key={item.href}
              to={item.href}
              className="group relative block min-h-[390px] overflow-hidden rounded-[28px] bg-neutral-900 sm:min-h-[460px] lg:min-h-[530px]"
              aria-label={`Разгледай категория ${item.title}`}
            >
              <img
                src={resolveAssetUrl(item.image)}
                alt={item.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/10" />
              <span className="absolute left-6 top-6 rounded-full border border-white/50 bg-black/25 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
                0{index + 1}
              </span>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6 sm:p-8">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[.18em] text-white/75">
                    {item.eyebrow}
                  </p>
                  <h3 className="text-2xl font-black leading-tight text-white sm:text-3xl">
                    {item.title}
                  </h3>
                  <span className="mt-3 inline-block text-sm font-semibold text-white/90">
                    Разгледай категорията
                  </span>
                </div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-neutral-950 transition-colors group-hover:bg-[#e86413] group-hover:text-white">
                  <ArrowUpRight size={22} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
