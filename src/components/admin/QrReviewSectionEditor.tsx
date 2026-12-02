import MediaUploader from "./MediaUploader";

type Content = Record<string, unknown>;
type Props = {
  sectionKey: string;
  content: Content;
  onChange: (content: Content) => void;
};
type Field = {
  key: string;
  label: string;
  image?: boolean;
  multiline?: boolean;
};
const f = (key: string, label: string, multiline = false): Field => ({
  key,
  label,
  multiline,
});
const img = (key: string, label: string): Field => ({
  key,
  label,
  image: true,
});
const SCHEMA: Record<string, { fields: Field[]; itemFields?: Field[] }> = {
  review_hero: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – ред 1"),
      f("heading_line2", "Заглавие – зелен текст"),
      f("description", "Описание", true),
      f("button_text", "Основен бутон"),
      f("button_url", "Линк на бутона"),
      f("secondary_button_text", "Втори бутон"),
      f("secondary_button_url", "Линк на втория бутон"),
      img("image_url", "Снимка на банера"),
    ],
  },
  review_strip: {
    fields: [
      f("item1", "Акцент 1"),
      f("item2", "Акцент 2"),
      f("item3", "Акцент 3"),
    ],
  },
  review_demo: {
    fields: [
      f("preview_label", "Надпис над телефона"),
      f("preview_heading", "Заглавие в телефона"),
      f("preview_description", "Текст в телефона"),
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – начало"),
      f("heading_accent", "Заглавие – зелен текст"),
      f("heading_line2", "Заглавие – край"),
      f("description", "Описание", true),
    ],
  },
  review_benefits: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – ред 1"),
      f("heading_line2", "Заглавие – ред 2"),
    ],
    itemFields: [f("title", "Заглавие"), f("text", "Описание", true)],
  },
  review_steps: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – начало"),
      f("heading_line2", "Заглавие – зелен текст"),
      f("description", "Описание", true),
    ],
    itemFields: [
      f("n", "Номер"),
      f("title", "Заглавие"),
      f("text", "Описание", true),
    ],
  },
  review_trust: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – начало"),
      f("heading_line2", "Заглавие – зелен текст"),
      f("description", "Описание", true),
    ],
  },
  review_gallery: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading_line1", "Заглавие – начало"),
      f("heading_line2", "Заглавие – зелен текст"),
      f("description", "Описание", true),
    ],
    itemFields: [
      img("src", "Снимка"),
      f("slug", "Адрес на продукта (slug)"),
      f("name", "Име"),
      f("type", "Тип"),
      f("desc", "Описание", true),
    ],
  },
  review_cta: {
    fields: [
      f("eyebrow", "Малък надпис"),
      f("heading", "Заглавие"),
      f("description", "Описание", true),
      f("button_text", "Текст на бутона"),
      f("button_url", "Линк на бутона"),
    ],
  },
};
export default function QrReviewSectionEditor({
  sectionKey,
  content,
  onChange,
}: Props) {
  const schema = SCHEMA[sectionKey];
  if (!schema)
    return (
      <p className="text-xs text-neutral-500">Няма редактор за тази секция.</p>
    );
  const set = (key: string, value: string) =>
    onChange({ ...content, [key]: value });
  const items: Content[] = Array.isArray(content.items)
    ? (content.items as Content[])
    : [];
  const changeItem = (index: number, key: string, value: string) =>
    onChange({
      ...content,
      items: items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    });
  const renderField = (
    field: Field,
    value: string,
    onValue: (v: string) => void,
  ) =>
    field.image ? (
      <MediaUploader
        key={field.key}
        label={field.label}
        value={value}
        onChange={onValue}
      />
    ) : (
      <label key={field.key} className="block space-y-1">
        <span className="text-xs font-semibold">{field.label}</span>
        {field.multiline ? (
          <textarea
            rows={3}
            value={value}
            onChange={(e) => onValue(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 p-3 text-sm outline-none focus:border-green-500"
          />
        ) : (
          <input
            value={value}
            onChange={(e) => onValue(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 p-3 text-sm outline-none focus:border-green-500"
          />
        )}
      </label>
    );
  return (
    <div className="space-y-4">
      {schema.fields.map((field) =>
        renderField(
          field,
          typeof content[field.key] === "string"
            ? (content[field.key] as string)
            : "",
          (v) => set(field.key, v),
        ),
      )}
      {schema.itemFields && (
        <div className="space-y-4 border-t pt-4">
          <h4 className="text-sm font-bold">Елементи ({items.length})</h4>
          {items.map((item, index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Елемент {index + 1}</span>
                <button
                  type="button"
                  className="text-xs text-red-600"
                  onClick={() =>
                    onChange({
                      ...content,
                      items: items.filter((_, i) => i !== index),
                    })
                  }
                >
                  Премахни
                </button>
              </div>
              {schema.itemFields?.map((field) =>
                renderField(
                  field,
                  typeof item[field.key] === "string"
                    ? (item[field.key] as string)
                    : "",
                  (v) => changeItem(index, field.key, v),
                ),
              )}
            </div>
          ))}
          <button
            type="button"
            className="w-full rounded-xl border border-dashed border-green-500 p-3 text-xs font-bold text-green-700"
            onClick={() => onChange({ ...content, items: [...items, {}] })}
          >
            + Добави елемент
          </button>
        </div>
      )}
    </div>
  );
}
