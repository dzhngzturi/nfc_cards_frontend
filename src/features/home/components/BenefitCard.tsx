import type { LucideIcon } from "lucide-react";

type BenefitCardProps = {
  title: string;
  description: string;
  Icon: LucideIcon;
};

export default function BenefitCard({
  title,
  description,
  Icon,
}: BenefitCardProps) {
  return (
    <article className="group rounded-2xl border border-white/10 bg-white/[.045] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#00b85c]/50 hover:bg-white/[.075] sm:p-7">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#00b85c]/15 text-[#31d17f] sm:mb-10">
        <Icon size={25} aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-white/55">{description}</p>
    </article>
  );
}
