import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

type FinalCtaContent = {
  eyebrow?: string;
  heading?: string;
  heading_accent?: string;
  description?: string;
  button_text?: string;
  button_url?: string;
};

type Props = { content?: FinalCtaContent };

const defaults = {
  eyebrow: "NFC CARDS",
  heading: "Готов ли си да развиеш",
  heading_accent: "бизнеса си?",
  description:
    "Дигитално меню, повече клиентски отзиви или модерна NFC визитка — избери правилното решение за твоя бизнес.",
  button_text: "ПОИСКАЙ ОФЕРТА",
  button_url: "/contact",
};

const FinalCtaSection: React.FC<Props> = ({ content = {} }) => {
  const data = { ...defaults, ...content };
  return (
    <section className="relative my-8 md:my-12 overflow-hidden rounded-[24px] bg-[#080a09] px-5 py-12 text-center text-white sm:px-12 md:py-24">
      <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#00b85c]/20 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-36 -left-20 h-72 w-72 rounded-full bg-[#00b85c]/10 blur-[80px]" />
      <div className="relative mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-[#32d487]">
          {data.eyebrow}
        </p>
        <h2
          className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl md:text-6xl"
          style={{ fontFamily: '"Red Hat Display",sans-serif' }}
        >
          {data.heading}{" "}
          <span className="text-[#00c96b]">{data.heading_accent}</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-white/65">
          {data.description}
        </p>
        <Link
          to={data.button_url || "/contact"}
          className="mt-9 inline-flex items-center justify-center gap-3 rounded-full bg-[#00b85c] px-9 py-4 text-sm font-extrabold text-white transition hover:bg-[#009a4d]"
        >
          {data.button_text} <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
};

export default FinalCtaSection;
