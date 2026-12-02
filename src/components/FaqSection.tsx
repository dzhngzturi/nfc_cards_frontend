import React, { useState } from "react";
import FaqItem from "./FaqItem";

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
  column?: "left" | "right";
};
type FaqContent = {
  eyebrow?: string;
  heading?: string;
  heading_accent?: string;
  description?: string;
  description_highlight?: string;
  items?: FaqEntry[];
};

type Props = { content?: FaqContent | Record<string, unknown> };

const FaqSection: React.FC<Props> = ({ content }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const data = (content || {}) as FaqContent;
  const items = Array.isArray(data.items) ? data.items : [];
  const left = items.filter((item) => item.column !== "right");
  const right = items.filter((item) => item.column === "right");

  const renderItem = (faq: FaqEntry) => (
    <div
      key={faq.id}
      className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_5px_22px_rgba(0,0,0,0.035)] transition-colors duration-200 hover:border-emerald-200"
    >
      <FaqItem
        question={faq.question}
        answer={faq.answer}
        isOpen={openId === faq.id}
        onToggle={() =>
          setOpenId((current) => (current === faq.id ? null : faq.id))
        }
      />
    </div>
  );

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="w-full py-14 sm:py-20 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-1 sm:px-4 md:px-6">
        <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#00a653] sm:text-xs">
            {data.eyebrow || ""}
          </p>
          <h2
            id="faq-title"
            className="mt-3 text-3xl font-black leading-tight tracking-tight text-[#111] sm:text-4xl md:text-5xl"
            style={{ fontFamily: '"Red Hat Display", sans-serif' }}
          >
            {data.heading || ""}{" "}
            <span className="text-[#00b85c]">{data.heading_accent || ""}</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-neutral-600 sm:text-base">
            {data.description || ""}{" "}
            {data.description_highlight && (
              <strong className="font-semibold text-neutral-800">
                {data.description_highlight}
              </strong>
            )}
          </p>
        </div>
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-5">
          <div className="space-y-3 md:space-y-5">{left.map(renderItem)}</div>
          <div className="space-y-3 md:space-y-5">{right.map(renderItem)}</div>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
