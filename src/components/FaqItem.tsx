// src/components/FaqItem.tsx
import React from "react";

type FaqItemProps = {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
};

const FaqItem: React.FC<FaqItemProps> = ({ question, answer, isOpen, onToggle }) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 transition"
      >
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-slate-900 transition ${
              isOpen ? "border-slate-900" : "border-slate-300"
            }`}
            aria-hidden="true"
          >
            {isOpen ? "−" : "+"}
          </span>

          <span className="text-base md:text-lg font-semibold text-slate-900">
            {question}
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="px-5 pb-5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-5">
            <p className="text-slate-800 text-sm md:text-base leading-relaxed whitespace-pre-line font-semibold">
              {answer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FaqItem;
