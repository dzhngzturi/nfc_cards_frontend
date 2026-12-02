import React from "react";

type Props = { items?: string[] };
const defaults = ["Без приложения", "Лесно управление", "QR & NFC технология"];

const HighlightsStrip: React.FC<Props> = ({ items }) => {
  const highlights = Array.isArray(items)
    ? items.filter((item): item is string => typeof item === "string")
    : defaults;
  return (
    <section
      aria-label="Основни предимства"
      className="border-b border-neutral-200 bg-white py-6 sm:py-9"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-5 text-center min-[420px]:grid-cols-3 min-[420px]:gap-4">
        {highlights.map((highlight, index) => (
          <div
            key={`${index}-${highlight}`}
            className="flex min-h-9 items-center justify-center text-[11px] font-bold uppercase leading-snug tracking-wide text-neutral-800 sm:text-sm sm:tracking-wider"
          >
            {highlight}
          </div>
        ))}
      </div>
    </section>
  );
};
export default HighlightsStrip;
