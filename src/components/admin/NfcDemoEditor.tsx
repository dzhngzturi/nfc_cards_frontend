import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const defaults = {
  eyebrow: "Как работи",
  heading: "Сподели контактите си с едно докосване.",
  description:
    "Доближи NFC картата до съвместим телефон и покажи дигиталната си визитка — без хартиени карти.",
};

export default function NfcDemoEditor({ content, onChange }: Props) {
  const [expanded, setExpanded] = useState(true);
  const getValue = (key: keyof typeof defaults) =>
    typeof content[key] === "string" ? (content[key] as string) : defaults[key];
  const update = (key: keyof typeof defaults, value: string) =>
    onChange({ ...content, [key]: value });

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-slate-900 hover:bg-slate-50"
        >
          Текст на NFC демонстрацията
          {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>
        {expanded && (
          <div className="space-y-4 border-t border-slate-100 p-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Малък надпис
              </span>
              <input
                type="text"
                value={getValue("eyebrow")}
                onChange={(event) => update("eyebrow", event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Заглавие
              </span>
              <textarea
                rows={2}
                value={getValue("heading")}
                onChange={(event) => update("heading", event.target.value)}
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Описание
              </span>
              <textarea
                rows={4}
                value={getValue("description")}
                onChange={(event) => update("description", event.target.value)}
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </label>
            <button
              type="button"
              onClick={() => onChange({ ...content, ...defaults })}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Възстанови оригиналните текстове
            </button>
          </div>
        )}
      </div>
      <div className="flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
        <Info size={16} className="mt-0.5 shrink-0" />
        <span>
          Видеото и анимацията се управляват от HeroVideo и не се променят тук.
          Запази секцията чрез бутона в TURITECH Studio.
        </span>
      </div>
    </div>
  );
}
