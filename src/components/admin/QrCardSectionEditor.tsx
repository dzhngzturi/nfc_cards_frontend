import { Plus, Trash2 } from "lucide-react";
import MediaUploader from "./MediaUploader";

type Content = Record<string, unknown>;
type Props = {
  sectionKey: string;
  content: Content;
  onChange: (content: Content) => void;
};
const labels: Record<string, string> = {
  eyebrow: "Малък надпис",
  heading: "Заглавие",
  heading_line1: "Заглавие – ред 1",
  heading_line2: "Заглавие – ред 2",
  heading_line3: "Заглавие – ред 3",
  heading_accent: "Оцветен текст в заглавието",
  description: "Описание",
  button_text: "Основен бутон – текст",
  button_url: "Основен бутон – адрес",
  secondary_button_text: "Втори бутон – текст",
  secondary_button_url: "Втори бутон – адрес",
  image_url: "Снимка",
  card_name: "Име върху картата",
  card_subtitle: "Подзаглавие върху картата",
  badge_text: "Текст в значката",
  note: "Бележка",
  item1: "Елемент 1",
  item2: "Елемент 2",
  item3: "Елемент 3",
  item4: "Елемент 4",
  title: "Заглавие",
  text: "Текст",
  subtitle: "Подзаглавие",
  image: "Снимка",
  n: "Номер",
  t: "Заглавие",
  d: "Описание",
  q: "Въпрос",
  a: "Отговор",
};
const templates: Record<string, Record<string, string>> = {
  qr_card_benefits: {
    title: "Ново предимство",
    text: "Описание на предимството",
  },
  qr_card_steps: { n: "04", t: "Нова стъпка", d: "Описание на стъпката" },
  qr_card_examples: {
    title: "Ново приложение",
    subtitle: "Описание",
    image: "",
  },
  qr_card_faq: { q: "Нов въпрос", a: "Отговор" },
};
const inputClass =
  "w-full rounded-xl border border-[#dce2e8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00b85c] focus:ring-2 focus:ring-[#00b85c]/10";
const listKeys: Record<string, string[]> = {
  qr_card_benefits: ["title", "text"],
  qr_card_steps: ["n", "t", "d"],
  qr_card_examples: ["title", "subtitle", "image"],
  qr_card_faq: ["q", "a"],
};
export default function QrCardSectionEditor({
  sectionKey,
  content,
  onChange,
}: Props) {
  const setField = (key: string, value: string) =>
    onChange({ ...content, [key]: value });
  const list = Array.isArray(content.items)
    ? content.items.filter(
        (v): v is Record<string, unknown> =>
          !!v && typeof v === "object" && !Array.isArray(v),
      )
    : [];
  const updateList = (items: Record<string, unknown>[]) =>
    onChange({ ...content, items });
  return (
    <div className="space-y-5">
      {Object.entries(content)
        .filter(
          ([key, value]) =>
            key !== "items" &&
            (typeof value === "string" || typeof value === "number"),
        )
        .map(([key, value]) => {
          const isImage = key === "image" || key.endsWith("image_url");
          const isLong = key === "description" || key === "note";
          if (isImage) {
            return (
              <MediaUploader
                key={key}
                label={labels[key] || key}
                value={String(value ?? "")}
                onChange={(url) => setField(key, url)}
              />
            );
          }
          return (
            <label key={key} className="block space-y-2">
              <span className="block text-xs font-semibold">
                {labels[key] || key}
              </span>
              {isLong ? (
                <textarea
                  rows={3}
                  className={inputClass}
                  value={String(value ?? "")}
                  onChange={(e) => setField(key, e.target.value)}
                />
              ) : (
                <input
                  className={inputClass}
                  value={String(value ?? "")}
                  onChange={(e) => setField(key, e.target.value)}
                />
              )}
            </label>
          );
        })}
      {listKeys[sectionKey] && (
        <div className="space-y-3 border-t pt-4">
          <h4 className="text-sm font-bold">Елементи ({list.length})</h4>
          {list.map((item, index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-[#e2e7e8] bg-[#f9fbfa] p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Елемент {index + 1}</span>
                <button
                  type="button"
                  title="Премахни"
                  onClick={() => updateList(list.filter((_, i) => i !== index))}
                  className="rounded-lg p-2 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              {listKeys[sectionKey].map((key) =>
                key === "image" ? (
                  <MediaUploader
                    key={key}
                    label={labels[key] || key}
                    value={String(item[key] ?? "")}
                    onChange={(url) =>
                      updateList(
                        list.map((v, i) =>
                          i === index ? { ...v, [key]: url } : v,
                        ),
                      )
                    }
                  />
                ) : (
                  <label key={key} className="block space-y-1.5">
                    <span className="block text-xs font-semibold">
                      {labels[key] || key}
                    </span>
                    {key === "text" || key === "d" || key === "a" ? (
                      <textarea
                        rows={3}
                        className={inputClass}
                        value={String(item[key] ?? "")}
                        onChange={(e) =>
                          updateList(
                            list.map((v, i) =>
                              i === index ? { ...v, [key]: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    ) : (
                      <input
                        className={inputClass}
                        value={String(item[key] ?? "")}
                        onChange={(e) =>
                          updateList(
                            list.map((v, i) =>
                              i === index ? { ...v, [key]: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    )}
                  </label>
                ),
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={index === 0}
                  className="text-xs underline disabled:opacity-30"
                  onClick={() => {
                    const next = [...list];
                    [next[index - 1], next[index]] = [
                      next[index],
                      next[index - 1],
                    ];
                    updateList(next);
                  }}
                >
                  Нагоре
                </button>
                <button
                  type="button"
                  disabled={index === list.length - 1}
                  className="text-xs underline disabled:opacity-30"
                  onClick={() => {
                    const next = [...list];
                    [next[index + 1], next[index]] = [
                      next[index],
                      next[index + 1],
                    ];
                    updateList(next);
                  }}
                >
                  Надолу
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#7ea78a] px-3 py-3 text-xs font-bold hover:bg-[#eefbf3]"
            onClick={() => updateList([...list, { ...templates[sectionKey] }])}
          >
            <Plus size={16} /> Добави елемент
          </button>
        </div>
      )}
      <p className="text-[11px] text-slate-500">
        Промените се публикуват след „Запази секцията“.
      </p>
    </div>
  );
}
