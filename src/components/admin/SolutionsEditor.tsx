import { useState } from "react";
import { ChevronDown, ChevronUp, Image as ImageIcon } from "lucide-react";
import MediaUploader from "./MediaUploader";
import { homeSolutions } from "../../features/home/data/solutions";

type SolutionPatch = {
  eyebrow?: string;
  title?: string;
  image?: string;
  href?: string;
};

type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const names = ["Дигитално меню", "Клиентски ревюта", "Дигитална визитка"];

export default function SolutionsEditor({ content, onChange }: Props) {
  const [expanded, setExpanded] = useState<number | null>(0);
  const patches: SolutionPatch[] = Array.isArray(content.items)
    ? content.items
        .slice(0, 3)
        .map((item) =>
          item && typeof item === "object" && !Array.isArray(item)
            ? (item as SolutionPatch)
            : {},
        )
    : [];

  const updateRoot = (key: string, value: string) =>
    onChange({ ...content, [key]: value });

  const updateItem = (
    index: number,
    key: keyof SolutionPatch,
    value: string,
  ) => {
    const next = Array.from({ length: 3 }, (_, i) => ({
      ...(patches[i] ?? {}),
    }));
    next[index] = { ...next[index], [key]: value };
    onChange({ ...content, items: next });
  };

  const field = (
    label: string,
    value: string,
    onValue: (value: string) => void,
    placeholder?: string,
  ) => (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <h4 className="text-sm font-bold text-slate-900">Заглавна част</h4>
        {field(
          "Малък надпис",
          String(content.eyebrow ?? ""),
          (v) => updateRoot("eyebrow", v),
          "Разгледай категориите",
        )}
        {field(
          "Заглавие",
          String(content.heading ?? ""),
          (v) => updateRoot("heading", v),
          "Избери своето решение.",
        )}
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Описание</span>
          <textarea
            rows={3}
            value={String(content.description ?? "")}
            onChange={(e) => updateRoot("description", e.target.value)}
            placeholder="Три начина да представиш бизнеса си по-модерно."
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
          />
        </label>
      </div>

      <div className="space-y-2">
        <h4 className="px-1 text-sm font-bold text-slate-900">
          Карти с решения (3)
        </h4>
        {names.map((name, index) => {
          const item = patches[index] ?? {};
          const isOpen = expanded === index;
          return (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-slate-50"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ImageIcon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900">
                    {item.title || name}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Карта {index + 1}
                  </span>
                </span>
                {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
              </button>
              {isOpen && (
                <div className="space-y-3 border-t border-slate-100 px-3 py-4">
                  {field("Малък надпис", item.eyebrow ?? "", (v) =>
                    updateItem(index, "eyebrow", v),
                  )}
                  {field("Заглавие на картата", item.title ?? "", (v) =>
                    updateItem(index, "title", v),
                  )}
                  <MediaUploader
                    label="Снимка на картата"
                    value={item.image || homeSolutions[index]?.image || ""}
                    onChange={(url) => updateItem(index, "image", url)}
                  />
                  <p className="text-[11px] leading-5 text-slate-500">
                    Качи JPG, PNG или WebP (до 5 MB). След качването натисни
                    „Запази промените“, за да публикуваш снимката. Ако премахнеш
                    снимката, ще се покаже оригиналната снимка на картата.
                  </p>
                  {field(
                    "Линк при натискане",
                    item.href ?? "",
                    (v) => updateItem(index, "href", v),
                    "/products/qr-menu",
                  )}
                  <p className="text-[11px] leading-5 text-slate-500">
                    Празните полета използват оригиналните стойности от сайта.
                    Снимката се качва през съществуващия медиен инструмент.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
