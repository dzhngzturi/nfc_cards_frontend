import { resolveAssetUrl } from "@/utils/assetUrl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Solution } from "../data/solutions";

type Props = {
  solution: Solution;
  index: number;
};

export default function SolutionCard({ solution, index }: Props) {
  return (
    <article className="group relative overflow-hidden rounded-[26px] border border-neutral-200 bg-[#f7f7f5] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col">
      <Link
        to={solution.href}
        className="block h-full flex flex-col"
        aria-label={`Разгледай ${solution.title}`}
      >
        {/* Използваме flex и по-гъвкава височина, а с object-contain гарантираме, че цялата графика се вижда */}
        <div className="relative h-[360px] sm:h-[420px] lg:h-[480px] w-full overflow-hidden bg-[#121a16] flex items-center justify-center p-4">
          <img
            src={resolveAssetUrl(solution.image)}
            alt={solution.title}
            loading="lazy"
            className="max-h-full max-w-full object-contain object-center transition-transform duration-700 group-hover:scale-105"
          />

          <span className="absolute left-5 top-5 z-10 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold tracking-widest text-neutral-700 shadow-sm">
            0{index + 1}
          </span>
        </div>

        <div className="flex items-end justify-between gap-4 p-6 sm:p-7 mt-auto bg-[#f7f7f5]">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.15em] text-neutral-500">
              {solution.eyebrow}
            </p>

            <h3 className="text-2xl font-extrabold tracking-tight text-neutral-950">
              {solution.title}
            </h3>

            <p className="mt-3 text-sm leading-6 text-neutral-600">
              {solution.description}
            </p>
          </div>

          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black text-white transition-colors group-hover:bg-[#ff7417]">
            <ArrowUpRight size={21} />
          </span>
        </div>
      </Link>
    </article>
  );
}
