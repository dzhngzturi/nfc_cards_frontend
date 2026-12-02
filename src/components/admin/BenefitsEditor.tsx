import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Type,
} from "lucide-react";

type BenefitItem = { title?: string; description?: string; icon?: string };
type BenefitsContent = {
  eyebrow?: string;
  heading?: string;
  heading_accent?: string;
  description?: string;
  items?: BenefitItem[];
  [key: string]: unknown;
};
type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const ICON_OPTIONS = [
  ["qr", "QR код"],
  ["mouse", "Докосване"],
  ["smartphone", "Телефон"],
  ["check", "Отметка"],
  ["star", "Звезда"],
  ["zap", "Светкавица"],
  ["shield", "Защита"],
  ["card", "Карта"],
  ["globe", "Глобус"],
  ["handshake", "Партньорство"],
] as const;

const inputClass =
  "w-full min-w-0 rounded-xl border border-[#e1e5e3] bg-white px-3 py-2.5 text-sm text-[#17211d] outline-none transition focus:border-[#00b86b] focus:ring-2 focus:ring-[#00b86b]/10";
const iconButtonClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3e7e4] bg-white text-[#66736c] transition hover:border-[#b9dccc] hover:bg-[#f0faf4] hover:text-[#07884c] disabled:cursor-not-allowed disabled:opacity-30";

export default function BenefitsEditor({ content, onChange }: Props) {
  const [textsOpen, setTextsOpen] = useState(true);
  const [openItem, setOpenItem] = useState<number | null>(null);

  const data = content as BenefitsContent;
  const items = Array.isArray(data.items) ? data.items : [];

  const update = (patch: Partial<BenefitsContent>) =>
    onChange({ ...content, ...patch });

  const updateItem = (index: number, patch: Partial<BenefitItem>) =>
    update({
      items: items.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    update({ items: next });
    setOpenItem((current) =>
      current === index ? target : current === target ? index : current,
    );
  };

  const remove = (index: number) => {
    update({ items: items.filter((_, i) => i !== index) });
    setOpenItem((current) => {
      if (current === null || current === index) return null;
      return current > index ? current - 1 : current;
    });
  };

  const add = () => {
    update({
      items: [
        ...items,
        { title: "Ново предимство", description: "", icon: "check" },
      ],
    });
    setOpenItem(items.length);
  };

  return (
    <div className="space-y-4 text-[#17211d]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold">Предимства</h3>
          <p className="mt-1 text-xs text-[#87928b]">
            Управление на текстовете и картите
          </p>
        </div>
        <span className="rounded-full bg-[#e9f9ef] px-2.5 py-1 text-[11px] font-bold text-[#07884c]">
          {items.length} карти
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e4e9e5] bg-white">
        <button
          type="button"
          aria-expanded={textsOpen}
          onClick={() => setTextsOpen((value) => !value)}
          className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition hover:bg-[#f8faf8]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f9ef] text-[#0aa561]">
            <Type size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Основни текстове</span>
            <span className="block truncate text-[11px] text-[#87928b]">
              Заглавие, акцент и описание
            </span>
          </span>
          {textsOpen ? (
            <ChevronDown size={17} className="text-[#87928b]" />
          ) : (
            <ChevronRight size={17} className="text-[#87928b]" />
          )}
        </button>
        {textsOpen && (
          <div className="space-y-3 border-t border-[#edf0ed] bg-[#fbfcfb] px-3.5 py-4">
            {(
              [
                ["eyebrow", "Малък надпис"],
                ["heading", "Основно заглавие"],
                ["heading_accent", "Зелена част на заглавието"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1.5">
                <span className="block text-xs font-semibold">{label}</span>
                <input
                  className={inputClass}
                  value={data[key] ?? ""}
                  onChange={(event) => update({ [key]: event.target.value })}
                />
              </label>
            ))}
            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold">Описание</span>
              <textarea
                className={inputClass}
                rows={3}
                value={data.description ?? ""}
                onChange={(event) =>
                  update({ description: event.target.value })
                }
              />
            </label>
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold">Карти ({items.length})</h4>
            <p className="mt-0.5 text-[11px] text-[#87928b]">
              Натисни карта, за да я редактираш
            </p>
          </div>
          <button
            type="button"
            onClick={add}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#e5f9ed] px-3 py-2 text-xs font-bold text-[#07884c] transition hover:bg-[#d4f3df]"
          >
            <Plus size={15} /> Добави
          </button>
        </div>

        {items.map((item, index) => {
          const expanded = openItem === index;
          const iconLabel =
            ICON_OPTIONS.find(([value]) => value === item.icon)?.[1] ?? "Икона";

          return (
            <div
              key={index}
              className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
                expanded ? "border-[#54c993]" : "border-[#e4e9e5]"
              }`}
            >
              <div className="flex items-center gap-2 px-2.5 py-2.5">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenItem(expanded ? null : index)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-left hover:bg-[#f8faf8]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf9f0] text-[#089a59]">
                    <Check size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold">
                      {item.title?.trim() || `Карта ${index + 1}`}
                    </span>
                    <span className="block truncate text-[11px] text-[#87928b]">
                      {index + 1}. {iconLabel}
                    </span>
                  </span>
                  {expanded ? (
                    <ChevronDown
                      size={16}
                      className="shrink-0 text-[#87928b]"
                    />
                  ) : (
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-[#87928b]"
                    />
                  )}
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    className={iconButtonClass}
                    disabled={index === 0}
                    aria-label={`Премести карта ${index + 1} нагоре`}
                    title="Нагоре"
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className={iconButtonClass}
                    disabled={index === items.length - 1}
                    aria-label={`Премести карта ${index + 1} надолу`}
                    title="Надолу"
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${iconButtonClass} hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
                    aria-label={`Изтрий карта ${index + 1}`}
                    title="Изтрий"
                    onClick={() => remove(index)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="space-y-3 border-t border-[#edf0ed] bg-[#fbfcfb] px-3.5 py-4">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold">
                      Заглавие
                    </span>
                    <input
                      className={inputClass}
                      value={item.title ?? ""}
                      onChange={(event) =>
                        updateItem(index, { title: event.target.value })
                      }
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold">
                      Описание
                    </span>
                    <textarea
                      className={inputClass}
                      rows={3}
                      value={item.description ?? ""}
                      onChange={(event) =>
                        updateItem(index, { description: event.target.value })
                      }
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold">Икона</span>
                    <select
                      className={inputClass}
                      value={item.icon ?? "check"}
                      onChange={(event) =>
                        updateItem(index, { icon: event.target.value })
                      }
                    >
                      {ICON_OPTIONS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="rounded-xl bg-[#f5f7f5] px-3 py-2.5 text-[11px] leading-relaxed text-[#7a877f]">
        Промените се записват с „Запази секцията“ в основния панел.
      </p>
    </div>
  );
}
