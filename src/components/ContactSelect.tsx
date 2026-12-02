import React, { useState, useRef, useEffect } from "react";

type ContactSelectProps = {
  value?: string | null;
  onChange?: (value: string) => void;
  name?: string;
  placeholder?: string;
};
const OPTIONS = [
  "Ресторант / бар",
  "Салон / студио",
  "Хотел / туристически обект",
  "Консултант / агенция",
  "Фрийлансър / експерт",
  "Друго",
];
const ContactSelect: React.FC<ContactSelectProps> = ({
  value,
  onChange,
  name = "businessType",
  placeholder = "Избери вид бизнес…",
}) => {
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState(value ?? "");
  const selected = value !== undefined ? (value ?? "") : internal;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);
  function selectOption(option: string) {
    setInternal(option);
    setOpen(false);
    onChange?.(option);
  }
  return (
    <div className="relative w-full" ref={ref}>
      <input type="hidden" name={name} value={selected} />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
      >
        {selected || placeholder}
      </button>
      {open && (
        <div
          className="animate-fade-in absolute left-0 right-0 z-30 mt-1 max-h-[60vh] overflow-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-lg"
          role="listbox"
        >
          {OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => selectOption(option)}
              role="option"
              aria-selected={selected === option}
              className={`block w-full px-3 py-2 text-left text-sm ${selected === option ? "bg-sky-50 font-medium text-sky-700" : "text-slate-700 hover:bg-sky-50"}`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
export default ContactSelect;
