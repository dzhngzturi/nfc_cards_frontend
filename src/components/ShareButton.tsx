import React, { useEffect, useRef, useState } from "react";
import { Check, Share2, X } from "lucide-react";

type Props = {
  url: string;
  title: string;
  text: string;
  label?: string;
  className?: string;
};

const ShareButton: React.FC<Props> = ({
  url,
  title,
  text,
  label,
  className,
}) => {
  const [notice, setNotice] = useState<"copied" | "error" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const notify = (value: "copied" | "error") => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(value);
    timer.current = setTimeout(() => setNotice(null), 2600);
  };

  const copyFallback = (value: string): boolean => {
    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.focus();
    input.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      document.body.removeChild(input);
    }
  };

  const doShare = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        // Ако системното споделяне не е налично, копираме адреса.
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        notify("copied");
        return;
      }
    } catch {
      // При HTTP адреси Clipboard API може да е блокиран.
    }

    notify(copyFallback(url) ? "copied" : "error");
  };

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={doShare}
        className={
          className ||
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#d9e7dc] bg-white px-5 py-2.5 text-sm font-semibold text-[#1d3b2b] shadow-sm transition hover:bg-[#f0f7f1]"
        }
      >
        <Share2 size={16} aria-hidden="true" />
        {label || "Сподели"}
      </button>
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="absolute right-0 top-full z-50 mt-2 flex min-w-max items-center gap-2 rounded-xl border border-[#d9e7dc] bg-white px-3 py-2 text-xs font-semibold text-[#1d3b2b] shadow-lg"
        >
          {notice === "copied" ? (
            <Check size={16} className="text-[#2f7950]" />
          ) : (
            <X size={16} className="text-red-600" />
          )}
          {notice === "copied"
            ? "Линкът е копиран"
            : "Неуспешно копиране на линка"}
        </div>
      )}
    </div>
  );
};

export default ShareButton;
