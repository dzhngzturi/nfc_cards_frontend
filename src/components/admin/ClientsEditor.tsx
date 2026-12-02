import ConfirmModal from "@/components/ui/ConfirmModal";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2, Users } from "lucide-react";
import { clients as defaultClients } from "../../features/home/data/clients";

type Client = { name: string; subtitle: string };
type Content = Record<string, unknown>;
type Props = { content?: Content; onChange: (content: Content) => void };

const validClients = (value: unknown): Client[] | null => {
  if (!Array.isArray(value)) return null;
  return value.filter(
    (entry): entry is Client =>
      !!entry &&
      typeof entry === "object" &&
      typeof entry.name === "string" &&
      typeof entry.subtitle === "string",
  );
};

export default function ClientsEditor({ content = {}, onChange }: Props) {
  const confirmation = useConfirmation();
  const [expanded, setExpanded] = useState<number | null>(null);
  const items = validClients(content.items) ?? defaultClients;
  const heading =
    typeof content.heading === "string" ? content.heading : "Нашите клиенти";
  const description =
    typeof content.description === "string"
      ? content.description
      : "Демонстрационни обозначения — предстои добавяне на потвърдени клиентски лога";

  const update = (patch: Content) => onChange({ ...content, ...patch });
  const updateItems = (next: Client[]) => update({ items: next });
  const edit = (index: number, patch: Partial<Client>) => {
    updateItems(
      items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    updateItems(next);
    setExpanded(from === expanded ? to : expanded === to ? from : expanded);
  };
  const remove = (index: number, confirmed = false) => {
    if (!confirmed) {
      confirmation.request(
        `Да изтрия ли клиент „${items[index].name || "Без име"}“?`,
        () => remove(index, true),
        true,
      );
      return;
    }
    updateItems(items.filter((_, i) => i !== index));
    setExpanded((current) =>
      current === index
        ? null
        : current !== null && current > index
          ? current - 1
          : current,
    );
  };
  const add = () => {
    updateItems([...items, { name: "", subtitle: "" }]);
    setExpanded(items.length);
  };

  const field =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10";
  return (
    <div className="space-y-4 text-slate-900">
      <ConfirmModal {...confirmation.modalProps} />
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Users size={17} />
          </span>
          Основен текст
        </div>
        <label className="mb-1.5 block text-xs font-semibold">Заглавие</label>
        <input
          className={field}
          value={heading}
          onChange={(e) => update({ heading: e.target.value })}
        />
        <label className="mb-1.5 mt-4 block text-xs font-semibold">
          Описание
        </label>
        <textarea
          className={field}
          rows={3}
          value={description}
          onChange={(e) => update({ description: e.target.value })}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            Клиенти{" "}
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {items.length}
            </span>
          </h3>
          <button
            type="button"
            onClick={add}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Plus size={15} /> Добави
          </button>
        </div>
        <div className="space-y-2">
          {items.map((item, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex items-center gap-2 p-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                  {item.name.trim().slice(0, 2).toUpperCase() || "?"}
                </div>
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setExpanded(expanded === index ? null : index)}
                  aria-expanded={expanded === index}
                >
                  <div className="truncate text-sm font-semibold">
                    {item.name || "Нов клиент"}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {item.subtitle || "Добави описание"}
                  </div>
                </button>
                <button
                  type="button"
                  title="Нагоре"
                  aria-label="Премести нагоре"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronUp size={15} />
                </button>
                <button
                  type="button"
                  title="Надолу"
                  aria-label="Премести надолу"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronDown size={15} />
                </button>
                <button
                  type="button"
                  title="Изтрий"
                  aria-label="Изтрий клиент"
                  onClick={() => remove(index)}
                  className="rounded-md p-1.5 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              {expanded === index && (
                <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Име
                    </label>
                    <input
                      className={field}
                      value={item.name}
                      onChange={(e) => edit(index, { name: e.target.value })}
                      placeholder="Напр. AVVA"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Подзаглавие
                    </label>
                    <input
                      className={field}
                      value={item.subtitle}
                      onChange={(e) =>
                        edit(index, { subtitle: e.target.value })
                      }
                      placeholder="Напр. Ресторант"
                    />
                  </div>
                  <button
                    type="button"
                    className="text-xs font-semibold text-emerald-700"
                    onClick={() => setExpanded(null)}
                  >
                    Готово
                  </button>
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Няма добавени клиенти. Натисни „Добави“.
            </p>
          )}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Промените се показват на сайта след „Запази промените“ в TURITECH
          Studio.
        </p>
      </div>
    </div>
  );
}
