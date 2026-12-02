import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileQuestion,
  Plus,
  Trash2,
  Type,
} from "lucide-react";

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
  column: "left" | "right";
};

type FaqContent = {
  eyebrow?: string;
  heading?: string;
  heading_accent?: string;
  description?: string;
  description_highlight?: string;
  items?: FaqEntry[];
  [key: string]: unknown;
};

type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const inputClass =
  "w-full rounded-xl border border-[#e2e5e4] bg-white px-3 py-2.5 text-sm text-[#17201c] outline-none transition focus:border-[#00b86b] focus:ring-2 focus:ring-[#00b86b]/10";
const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3e7e5] bg-white text-[#55615b] transition hover:bg-[#f1f7f3] disabled:cursor-not-allowed disabled:opacity-30";

const headingFields = [
  { key: "eyebrow", label: "Малък надпис" },
  { key: "heading", label: "Заглавие" },
  { key: "heading_accent", label: "Зелена част от заглавието" },
  { key: "description", label: "Описание", multiline: true },
  { key: "description_highlight", label: "Удебелен текст в описанието" },
] as const;

export default function FaqEditor({ content, onChange }: Props) {
  const data = content as FaqContent;
  const items: FaqEntry[] = Array.isArray(data.items) ? data.items : [];
  const [showHeading, setShowHeading] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const update = (patch: Partial<FaqContent>) =>
    onChange({ ...content, ...patch });

  const changeItem = (index: number, patch: Partial<FaqEntry>) =>
    update({
      items: items.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    update({ items: next });
  };

  const addItem = () => {
    const id = `faq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    update({
      items: [...items, { id, question: "", answer: "", column: "left" }],
    });
    setOpenId(id);
  };

  const removeItem = (index: number) => {
    const removed = items[index];
    update({ items: items.filter((_, i) => i !== index) });
    if (openId === removed.id) setOpenId(null);
  };

  return (
    <div className="space-y-3 pb-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div>
          <h3 className="text-sm font-extrabold text-[#17201c]">
            Въпроси и отговори
          </h3>
          <p className="mt-1 text-[11px] text-neutral-500">
            Редактирай текстовете и подреди въпросите.
          </p>
        </div>
        <span className="rounded-full bg-[#e8f8ef] px-2.5 py-1 text-xs font-bold text-[#00894d]">
          {items.length} въпроса
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#e4e9e6] bg-white">
        <button
          type="button"
          aria-expanded={showHeading}
          onClick={() => setShowHeading((current) => !current)}
          className="flex w-full items-center gap-2.5 px-3 py-3 text-left transition hover:bg-[#f7faf8]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e9f8ef] text-[#009c58]">
            <Type size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-[#17201c]">
              Заглавие и описание
            </span>
            <span className="block truncate text-[11px] text-neutral-500">
              {data.heading || "Основни текстове на секцията"}
              {data.heading_accent ? ` ${data.heading_accent}` : ""}
            </span>
          </span>
          {showHeading ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
        </button>
        {showHeading && (
          <div className="space-y-3 border-t border-[#edf0ee] bg-[#fcfdfc] p-3">
            {headingFields.map(({ key, label, ...rest }) => (
              <label key={key} className="block space-y-1.5">
                <span className="block text-xs font-semibold text-[#39463e]">
                  {label}
                </span>
                {"multiline" in rest && rest.multiline ? (
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={String(data[key] ?? "")}
                    onChange={(e) => update({ [key]: e.target.value })}
                  />
                ) : (
                  <input
                    className={inputClass}
                    value={String(data[key] ?? "")}
                    onChange={(e) => update({ [key]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#e4e9e6] bg-white p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileQuestion size={17} className="text-[#009c58]" />
            <h4 className="text-xs font-extrabold text-[#17201c]">
              Въпроси ({items.length})
            </h4>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 rounded-lg bg-[#e6f9ee] px-2.5 py-2 text-xs font-bold text-[#008e4f] transition hover:bg-[#d1f4e0]"
          >
            <Plus size={14} /> Добави
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item, index) => {
            const expanded = openId === item.id;
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-xl border transition ${
                  expanded
                    ? "border-[#38c982] bg-[#f8fdf9]"
                    : "border-[#e5e9e7] bg-white"
                }`}
              >
                <div className="flex items-center gap-1.5 p-2">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? null : item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1.5 text-left hover:bg-[#f3f8f5]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#eef5f0] text-[11px] font-bold text-[#288653]">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-[#17201c]">
                        {item.question || `Нов въпрос ${index + 1}`}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-neutral-500">
                        {item.column === "right"
                          ? "Дясна колона"
                          : "Лява колона"}
                      </span>
                    </span>
                    {expanded ? (
                      <ChevronDown
                        size={16}
                        className="shrink-0 text-[#008e4f]"
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className="shrink-0 text-neutral-400"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    title="Премести нагоре"
                    aria-label={`Премести въпрос ${index + 1} нагоре`}
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    title="Премести надолу"
                    aria-label={`Премести въпрос ${index + 1} надолу`}
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
                    title="Изтрий въпроса"
                    aria-label={`Изтрий въпрос ${index + 1}`}
                    onClick={() => removeItem(index)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {expanded && (
                  <div className="space-y-3 border-t border-[#e5eee8] p-3">
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-semibold">
                        Въпрос
                      </span>
                      <input
                        className={inputClass}
                        value={item.question ?? ""}
                        onChange={(e) =>
                          changeItem(index, { question: e.target.value })
                        }
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-semibold">
                        Отговор
                      </span>
                      <textarea
                        rows={5}
                        className={inputClass}
                        value={item.answer ?? ""}
                        onChange={(e) =>
                          changeItem(index, { answer: e.target.value })
                        }
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-semibold">
                        Колона
                      </span>
                      <select
                        className={inputClass}
                        value={item.column === "right" ? "right" : "left"}
                        onChange={(e) =>
                          changeItem(index, {
                            column: e.target.value as "left" | "right",
                          })
                        }
                      >
                        <option value="left">Лява</option>
                        <option value="right">Дясна</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {items.length === 0 && (
          <p className="py-5 text-center text-xs text-neutral-500">
            Няма добавени въпроси.
          </p>
        )}
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-neutral-500">
        Промените се публикуват след натискане на „Запази секцията“ в основния
        редактор.
      </p>
    </div>
  );
}
