import { Check, MousePointerClick, QrCode, Smartphone, Star, Zap, ShieldCheck, CreditCard, Globe, HeartHandshake, type LucideIcon } from "lucide-react";
import BenefitCard from "./BenefitCard";

type BenefitItem = { title?: string; description?: string; icon?: string };
export type BenefitsContent = {
  eyebrow?: string;
  heading?: string;
  heading_accent?: string;
  description?: string;
  items?: BenefitItem[];
};

type Props = { content?: BenefitsContent | null };

const ICONS: Record<string, LucideIcon> = {
  qr: QrCode, mouse: MousePointerClick, smartphone: Smartphone, check: Check,
  star: Star, zap: Zap, shield: ShieldCheck, card: CreditCard, globe: Globe, handshake: HeartHandshake,
};

export default function BenefitsSection({ content }: Props) {
  const items = Array.isArray(content?.items) ? content.items : [];
  return (
    <section id="benefits" aria-labelledby="benefits-title" className="relative overflow-hidden bg-[#080a09] py-12 text-white md:py-28">
      <div className="pointer-events-none absolute -right-24 -top-40 h-[500px] w-[500px] rounded-full bg-[#00b85c]/10 blur-[110px]" />
      <div className="relative mx-auto max-w-7xl px-5 md:px-10">
        <div className="mb-8 grid gap-5 md:grid-cols-2 md:items-end md:gap-16">
          <div>
            {content?.eyebrow && <p className="mb-4 text-xs font-bold uppercase tracking-[.25em] text-[#35cf82]">{content.eyebrow}</p>}
            <h2 id="benefits-title" className="text-4xl font-black leading-[1.08] tracking-tight md:text-6xl">
              {content?.heading ?? ""} {content?.heading_accent && <span className="text-[#00b85c]">{content.heading_accent}</span>}
            </h2>
          </div>
          {content?.description && <p className="max-w-lg text-base leading-8 text-white/60">{content.description}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((benefit, index) => (
            <BenefitCard
              key={`${index}-${benefit.title ?? ""}`}
              title={benefit.title ?? ""}
              description={benefit.description ?? ""}
              Icon={ICONS[benefit.icon ?? ""] ?? Check}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
