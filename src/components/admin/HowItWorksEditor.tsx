import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CreditCard,
  ListOrdered,
  MousePointerClick,
  Plus,
  Smartphone,
  Trash2,
  Type,
} from "lucide-react";

type Step = { title: string; desc: string; icon: string };
type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const icons = ["mouse", "qr", "smartphone", "card", "star", "menu"];
const inputClass =
  "w-full min-w-0 rounded-xl border border-[#e3e7e5] bg-white px-3 py-2.5 text-sm text-[#15211b] outline-none transition focus:border-[#00b85c] focus:ring-2 focus:ring-[#00b85c]/10";
const iconButtonClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3e7e5] bg-white text-[#4b5a51] transition hover:border-[#b4d9c3] hover:bg-[#f0faf4] disabled:cursor-not-allowed disabled:opacity-35";

export default function HowItWorksEditor({ content, onChange }: Props) {
  const [expanded, setExpanded] = useState<string[]>(["main", "steps"]);
  const [openStep, setOpenStep] = useState<number | null>(null);

  const items: Step[] = Array.isArray(content.items)
    ? (content.items as Step[])
    : [];
  const visual =
    content.visual &&
    typeof content.visual === "object" &&
    !Array.isArray(content.visual)
      ? (content.visual as Record<string, unknown>)
      : {};

  const update = (patch: Record<string, unknown>) =>
    onChange({ ...content, ...patch });
  const updateItem = (index: number, patch: Partial<Step>) =>
    update({
      items: items.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  const updateVisual = (key: string, value: string) =>
    update({ visual: { ...visual, [key]: value } });

  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  const swap = (a: number, b: number) => {
    if (a < 0 || b < 0 || a >= items.length || b >= items.length) return;
    const next = [...items];
    [next[a], next[b]] = [next[b], next[a]];
    update({ items: next });
    setOpenStep((current) => (current === a ? b : current === b ? a : current));
  };

  const field = (
    label: string,
    value: string,
    onValue: (value: string) => void,
    multiline = false,
  ) => (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-[#34443b]">
        {label}
      </span>
      {multiline ? (
        <textarea
          rows={3}
          className={`${inputClass} resize-y`}
          value={value}
          onChange={(e) => onValue(e.target.value)}
        />
      ) : (
        <input
          className={inputClass}
          value={value}
          onChange={(e) => onValue(e.target.value)}
        />
      )}
    </label>
  );

  const topField = (key: string, label: string, multiline = false) =>
    field(
      label,
      String(content[key] ?? ""),
      (value) => update({ [key]: value }),
      multiline,
    );
  const visualField = (key: string, label: string, multiline = false) =>
    field(
      label,
      String(visual[key] ?? ""),
      (value) => updateVisual(key, value),
      multiline,
    );

  const panel = (
    id: string,
    title: string,
    icon: React.ReactNode,
    children: React.ReactNode,
    detail?: string,
  ) => {
    const isOpen = expanded.includes(id);
    return (
      <section className="overflow-hidden rounded-2xl border border-[#e5eae7] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.025)]">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => toggle(id)}
          className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition hover:bg-[#f7faf8]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf9f0] text-[#00a956]">
            {icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#18231d]">
              {title}
            </span>
            {detail && (
              <span className="mt-0.5 block text-[11px] text-[#829087]">
                {detail}
              </span>
            )}
          </span>
          {isOpen ? (
            <ChevronDown size={17} className="text-[#78867d]" />
          ) : (
            <ChevronRight size={17} className="text-[#78867d]" />
          )}
        </button>
        {isOpen && (
          <div className="space-y-3 border-t border-[#edf0ee] px-3.5 py-4">
            {children}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-3 pb-4">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h3 className="text-sm font-extrabold text-[#15211b]">Как работи?</h3>
          <p className="mt-0.5 text-xs text-[#829087]">
            Редактирай само нужната част
          </p>
        </div>
        <span className="rounded-full bg-[#eaf9f0] px-2.5 py-1 text-[11px] font-bold text-[#078749]">
          {items.length} стъпки
        </span>
      </div>

      {panel(
        "main",
        "Основни текстове",
        <Type size={18} />,
        <>
          {topField("eyebrow", "Малък надпис")}
          {topField("heading", "Заглавие")}
          {topField("description", "Описание", true)}
        </>,
        "Заглавие, надпис и описание",
      )}

      {panel(
        "steps",
        `Стъпки (${items.length})`,
        <ListOrdered size={18} />,
        <>
          <div className="space-y-2">
            {items.map((item, index) => {
              const isOpen = openStep === index;
              return (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-[#e5eae7] bg-[#fbfcfb]"
                >
                  <div className="flex min-w-0 items-center gap-2 p-2">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenStep(isOpen ? null : index)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eaf9f0] text-xs font-bold text-[#078749]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#1b2820]">
                        {item.title || `Стъпка ${index + 1}`}
                      </span>
                      {isOpen ? (
                        <ChevronDown size={15} />
                      ) : (
                        <ChevronRight size={15} />
                      )}
                    </button>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        className={iconButtonClass}
                        disabled={index === 0}
                        title="Нагоре"
                        aria-label={`Премести стъпка ${index + 1} нагоре`}
                        onClick={() => swap(index, index - 1)}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className={iconButtonClass}
                        disabled={index === items.length - 1}
                        title="Надолу"
                        aria-label={`Премести стъпка ${index + 1} надолу`}
                        onClick={() => swap(index, index + 1)}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className={`${iconButtonClass} hover:!border-red-200 hover:!bg-red-50 hover:!text-red-600`}
                        title="Премахни"
                        aria-label={`Изтрий стъпка ${index + 1}`}
                        onClick={() => {
                          update({
                            items: items.filter((_, i) => i !== index),
                          });
                          setOpenStep(null);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="space-y-3 border-t border-[#e5eae7] bg-white p-3">
                      {field("Заглавие", item.title ?? "", (value) =>
                        updateItem(index, { title: value }),
                      )}
                      {field(
                        "Описание",
                        item.desc ?? "",
                        (value) => updateItem(index, { desc: value }),
                        true,
                      )}
                      <label className="block space-y-1.5">
                        <span className="block text-xs font-semibold text-[#34443b]">
                          Икона
                        </span>
                        <select
                          className={inputClass}
                          value={item.icon ?? "mouse"}
                          onChange={(e) =>
                            updateItem(index, { icon: e.target.value })
                          }
                        >
                          {!icons.includes(item.icon) && (
                            <option value={item.icon}>{item.icon}</option>
                          )}
                          {icons.map((name) => (
                            <option key={name} value={name}>
                              {name}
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
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#9ed8b6] bg-[#f0faf4] px-3 py-2.5 text-xs font-bold text-[#078749] transition hover:bg-[#e2f7e9]"
            onClick={() => {
              update({
                items: [...items, { title: "", desc: "", icon: "mouse" }],
              });
              setOpenStep(items.length);
            }}
          >
            <Plus size={15} /> Добави стъпка
          </button>
        </>,
        "Добавяне, редакция и подредба",
      )}

      {panel(
        "phone",
        "Визуализация на телефона",
        <Smartphone size={18} />,
        <>
          {visualField("label", "Малък надпис в телефона")}
          {visualField("heading", "Заглавие в телефона", true)}
          {visualField("subtitle", "Подзаглавие в телефона")}
          {visualField("menu_label", "Ред: Дигитално меню")}
          {visualField("review_label", "Ред: Дигитални ревюта")}
          {visualField("card_label", "Ред: Дигитална визитка")}
        </>,
        "Текстовете в екрана",
      )}

      {panel(
        "card",
        "NFC карта",
        <CreditCard size={18} />,
        <>
          {visualField("card_title", "Надпис върху NFC картата")}
          {visualField("card_subtitle", "Малък надпис върху NFC картата")}
        </>,
        "Надписи върху картата",
      )}

      {panel(
        "button",
        "Бутон и линк",
        <MousePointerClick size={18} />,
        <>
          {topField("button_text", "Текст на бутона")}
          {topField("button_url", "Линк на бутона")}
        </>,
        "Призив за действие",
      )}
    </div>
  );
}
