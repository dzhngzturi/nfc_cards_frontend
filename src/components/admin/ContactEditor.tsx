import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileText,
  ListChecks,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  ClipboardList,
} from "lucide-react";

type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

type Field = { key: string; label: string; multiline?: boolean };
type PanelKey = "text" | "bullets" | "email" | "form" | "disclaimer";

const inputClass =
  "w-full min-w-0 rounded-xl border border-[#e1e5e9] bg-white px-3 py-2.5 text-sm text-[#17212b] outline-none transition focus:border-[#00b96b] focus:ring-2 focus:ring-[#00b96b]/10";
const iconButtonClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e4e8eb] bg-white text-[#53606d] transition hover:bg-[#f2f6f4] disabled:cursor-not-allowed disabled:opacity-35";

const textFields: Field[] = [
  { key: "eyebrow", label: "Малък надпис" },
  { key: "heading", label: "Начало на заглавието" },
  { key: "heading_highlight", label: "Оцветена част от заглавието" },
  { key: "heading_suffix", label: "Край на заглавието" },
  { key: "description", label: "Описание", multiline: true },
];
const emailFields: Field[] = [{ key: "email", label: "Контактен имейл" }];
const formFields: Field[] = [
  { key: "form_heading", label: "Заглавие на формата" },
  { key: "name_label", label: "Етикет: име" },
  { key: "name_placeholder", label: "Подсказка: име" },
  { key: "email_label", label: "Етикет: имейл" },
  { key: "email_placeholder", label: "Подсказка: имейл" },
  { key: "phone_label", label: "Етикет: телефон" },
  { key: "phone_placeholder", label: "Подсказка: телефон" },
  { key: "business_label", label: "Етикет: вид бизнес" },
  { key: "business_placeholder", label: "Подсказка: вид бизнес" },
  { key: "message_label", label: "Етикет: съобщение" },
  {
    key: "message_placeholder",
    label: "Подсказка: съобщение",
    multiline: true,
  },
  { key: "submit_text", label: "Текст на бутона" },
];
const disclaimerFields: Field[] = [
  { key: "disclaimer", label: "Текст под формата", multiline: true },
];

export default function ContactEditor({ content, onChange }: Props) {
  const [openPanel, setOpenPanel] = useState<PanelKey | null>("text");
  const [openBullet, setOpenBullet] = useState<number | null>(null);

  const update = (patch: Record<string, unknown>) =>
    onChange({ ...content, ...patch });
  const bullets = Array.isArray(content.bullets)
    ? content.bullets.map(String)
    : [];
  const setBullets = (next: string[]) => update({ bullets: next });

  const renderFields = (fields: Field[]) => (
    <div className="space-y-3">
      {fields.map(({ key, label, multiline }) => (
        <label key={key} className="block space-y-1.5">
          <span className="block text-xs font-semibold text-[#334155]">
            {label}
          </span>
          {multiline ? (
            <textarea
              rows={3}
              className={inputClass + " resize-y"}
              value={String(content[key] ?? "")}
              onChange={(event) => update({ [key]: event.target.value })}
            />
          ) : (
            <input
              className={inputClass}
              value={String(content[key] ?? "")}
              onChange={(event) => update({ [key]: event.target.value })}
            />
          )}
        </label>
      ))}
    </div>
  );

  const panels: {
    key: PanelKey;
    title: string;
    subtitle: string;
    icon: typeof FileText;
    fields?: Field[];
  }[] = [
    {
      key: "text",
      title: "Основни текстове",
      subtitle: "Заглавие и описание",
      icon: FileText,
      fields: textFields,
    },
    {
      key: "bullets",
      title: "Предимства",
      subtitle: `${bullets.length} реда`,
      icon: ListChecks,
    },
    {
      key: "email",
      title: "Контактен имейл",
      subtitle: String(content.email || "Имейл адрес"),
      icon: Mail,
      fields: emailFields,
    },
    {
      key: "form",
      title: "Форма за запитвания",
      subtitle: "Етикети, подсказки и бутон",
      icon: ClipboardList,
      fields: formFields,
    },
    {
      key: "disclaimer",
      title: "Текст за съгласие",
      subtitle: "Съобщение под формата",
      icon: ShieldCheck,
      fields: disclaimerFields,
    },
  ];

  const moveBullet = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= bullets.length) return;
    const next = [...bullets];
    [next[index], next[target]] = [next[target], next[index]];
    setBullets(next);
    if (openBullet === index) setOpenBullet(target);
    else if (openBullet === target) setOpenBullet(index);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2 px-1 pb-1">
        <div>
          <h3 className="text-sm font-extrabold text-[#111827]">
            Контактна секция
          </h3>
          <p className="mt-1 text-xs text-[#7b8794]">
            Избери панел, за да редактираш съдържанието.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#e8f8ef] px-2.5 py-1 text-[10px] font-bold text-[#008a50]">
          CMS
        </span>
      </div>

      {panels.map((panel) => {
        const expanded = openPanel === panel.key;
        const Icon = panel.icon;
        return (
          <div
            key={panel.key}
            className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
              expanded ? "border-[#9ce5c0] shadow-sm" : "border-[#e4e8eb]"
            }`}
          >
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpenPanel(expanded ? null : panel.key)}
              className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-[#fafcfb]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf8f0] text-[#00a65b]">
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-[#17212b]">
                  {panel.title}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-[#82909e]">
                  {panel.subtitle}
                </span>
              </span>
              {expanded ? (
                <ChevronDown size={17} className="shrink-0 text-[#667381]" />
              ) : (
                <ChevronRight size={17} className="shrink-0 text-[#667381]" />
              )}
            </button>

            {expanded && (
              <div className="border-t border-[#edf0f2] px-3 pb-3 pt-3">
                {panel.fields && renderFields(panel.fields)}
                {panel.key === "bullets" && (
                  <div className="space-y-2.5">
                    {bullets.map((item, index) => {
                      const isOpen = openBullet === index;
                      return (
                        <div
                          key={index}
                          className="overflow-hidden rounded-xl border border-[#e4e8eb] bg-[#fcfdfd]"
                        >
                          <div className="flex items-center gap-1.5 px-2 py-2">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setOpenBullet(isOpen ? null : index)
                              }
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eaf8f0] text-[11px] font-bold text-[#008f53]">
                                {index + 1}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#25313b]">
                                {item || `Предимство ${index + 1}`}
                              </span>
                              {isOpen ? (
                                <ChevronDown
                                  size={14}
                                  className="shrink-0 text-[#7b8794]"
                                />
                              ) : (
                                <ChevronRight
                                  size={14}
                                  className="shrink-0 text-[#7b8794]"
                                />
                              )}
                            </button>
                            <button
                              type="button"
                              className={iconButtonClass}
                              disabled={index === 0}
                              title="Нагоре"
                              aria-label={`Премести предимство ${index + 1} нагоре`}
                              onClick={() => moveBullet(index, -1)}
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className={iconButtonClass}
                              disabled={index === bullets.length - 1}
                              title="Надолу"
                              aria-label={`Премести предимство ${index + 1} надолу`}
                              onClick={() => moveBullet(index, 1)}
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              className={
                                iconButtonClass + " hover:text-red-600"
                              }
                              title="Изтрий"
                              aria-label={`Изтрий предимство ${index + 1}`}
                              onClick={() => {
                                setBullets(
                                  bullets.filter((_, j) => j !== index),
                                );
                                setOpenBullet((current) =>
                                  current === null
                                    ? null
                                    : current === index
                                      ? null
                                      : current > index
                                        ? current - 1
                                        : current,
                                );
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          {isOpen && (
                            <div className="border-t border-[#edf0f2] px-3 py-3">
                              <label className="block space-y-1.5">
                                <span className="text-xs font-semibold text-[#334155]">
                                  Текст на предимството
                                </span>
                                <textarea
                                  rows={3}
                                  className={inputClass + " resize-y"}
                                  value={item}
                                  onChange={(event) =>
                                    setBullets(
                                      bullets.map((value, j) =>
                                        j === index
                                          ? event.target.value
                                          : value,
                                      ),
                                    )
                                  }
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#b8dcca] bg-[#f0fbf5] px-3 py-2.5 text-xs font-bold text-[#008f53] transition hover:bg-[#e2f7eb]"
                      onClick={() => {
                        setBullets([...bullets, "Ново предимство"]);
                        setOpenBullet(bullets.length);
                      }}
                    >
                      <Plus size={15} /> Добави предимство
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      <p className="px-1 pt-1 text-[11px] leading-relaxed text-[#82909e]">
        Промените се записват чрез „Запази секцията“ в основния панел.
        Изпращането на запитвания и валидацията остават непроменени.
      </p>
    </div>
  );
}
