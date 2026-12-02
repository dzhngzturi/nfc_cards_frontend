type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const fields = [
  { key: "eyebrow", label: "Малък надпис", fallback: "NFC CARDS" },
  { key: "heading", label: "Заглавие", fallback: "Готов ли си да развиеш" },
  {
    key: "heading_accent",
    label: "Зелена част на заглавието",
    fallback: "бизнеса си?",
  },
  {
    key: "description",
    label: "Описание",
    fallback:
      "Дигитално меню, повече клиентски отзиви или модерна NFC визитка — избери правилното решение за твоя бизнес.",
  },
  { key: "button_text", label: "Текст на бутона", fallback: "ПОИСКАЙ ОФЕРТА" },
  { key: "button_url", label: "Адрес на бутона", fallback: "/contact" },
] as const;

export default function FinalCtaEditor({ content, onChange }: Props) {
  return (
    <div className="space-y-3 rounded-lg border border-[#e5e5e2] p-3">
      <p className="text-xs font-semibold">Финален призив</p>
      {fields.map(({ key, label, fallback }) => (
        <label key={key} className="block">
          <span className="mb-1 block text-xs font-semibold">{label}</span>
          {key === "description" ? (
            <textarea
              rows={4}
              className="w-full rounded-lg border border-[#dededb] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111]"
              value={
                typeof content[key] === "string"
                  ? (content[key] as string)
                  : fallback
              }
              onChange={(e) => onChange({ ...content, [key]: e.target.value })}
            />
          ) : (
            <input
              className="w-full rounded-lg border border-[#dededb] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111]"
              value={
                typeof content[key] === "string"
                  ? (content[key] as string)
                  : fallback
              }
              onChange={(e) => onChange({ ...content, [key]: e.target.value })}
            />
          )}
        </label>
      ))}
    </div>
  );
}
