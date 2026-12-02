import {
  ArrowRight,
  CreditCard,
  MousePointerClick,
  QrCode,
  Smartphone,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { Link } from "react-router-dom";

export type StepItem = { title: string; desc: string; icon: string };
export type StepsContent = {
  items?: StepItem[];
  button_text?: string;
  button_url?: string;
};

const STEP_ICONS = {
  mouse: MousePointerClick,
  qr: QrCode,
  smartphone: Smartphone,
  card: CreditCard,
  star: Star,
  menu: UtensilsCrossed,
} as const;

export default function HowItWorksSteps({
  content,
}: {
  content?: StepsContent;
}) {
  const items = Array.isArray(content?.items) ? content.items : [];
  return (
    <div className="space-y-9">
      {items.map((item, index) => {
        const Icon =
          STEP_ICONS[item.icon as keyof typeof STEP_ICONS] ?? MousePointerClick;
        return (
          <div
            key={index}
            className="group flex gap-5 border-b border-neutral-200 pb-8 last:border-0"
          >
            <div className="flex shrink-0 flex-col items-center gap-3">
              <span className="text-3xl font-black text-[#00b85c] sm:text-4xl">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#141414] shadow-sm">
                <Icon size={23} />
              </div>
            </div>
            <div className="pt-1">
              <h3 className="text-xl font-extrabold text-[#151515] sm:text-2xl">
                {item.title}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-7 text-neutral-600 sm:text-base">
                {item.desc}
              </p>
            </div>
          </div>
        );
      })}
      {content?.button_text && content?.button_url && (
        <Link
          to={content.button_url}
          className="inline-flex items-center gap-3 rounded-full bg-[#00b85c] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#009a4d]"
        >
          {content.button_text} <ArrowRight size={18} />
        </Link>
      )}
    </div>
  );
}
