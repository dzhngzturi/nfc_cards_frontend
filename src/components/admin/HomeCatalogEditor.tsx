import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { fetchProducts, type Product, type Variant } from "../../api/products";
import { formatEURFromCents } from "../../utils/formatPrice";

type CatalogContent = {
  eyebrow?: string;
  heading?: string;
  description?: string;
  button_text?: string;
  button_url?: string;
  limit?: number | string;
  variant_ids?: number[];
  [key: string]: unknown;
};
type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};
type Choice = { product: Product; variant: Variant };
const fieldClass =
  "w-full rounded-lg border border-[#dededb] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111]";
const buttonClass =
  "rounded-lg border border-[#dededb] bg-white px-3 py-2 text-xs font-medium hover:bg-[#f6f6f4] disabled:opacity-40";

export default function HomeCatalogEditor({ content, onChange }: Props) {
  const data = content as CatalogContent;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [candidate, setCandidate] = useState("");

  useEffect(() => {
    let alive = true;
    fetchProducts()
      .then((result) => {
        if (alive) setProducts(Array.isArray(result) ? result : []);
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const choices = useMemo<Choice[]>(
    () =>
      products.flatMap((product) =>
        (product.variants || []).map((variant) => ({ product, variant })),
      ),
    [products],
  );
  const selectedIds = Array.isArray(data.variant_ids)
    ? data.variant_ids
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0)
    : [];
  const available = choices.filter(
    ({ variant }) => !selectedIds.includes(variant.id),
  );
  const selected = selectedIds.map((id) => ({
    id,
    choice: choices.find(({ variant }) => variant.id === id),
  }));

  function update(patch: Partial<CatalogContent>) {
    onChange({ ...content, ...patch });
  }
  function field(
    label: string,
    key: "eyebrow" | "heading" | "description" | "button_text" | "button_url",
  ) {
    return (
      <label className="block space-y-1" key={key}>
        <span className="block text-xs font-semibold">{label}</span>
        {key === "description" ? (
          <textarea
            rows={3}
            className={fieldClass}
            value={String(data[key] ?? "")}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        ) : (
          <input
            className={fieldClass}
            value={String(data[key] ?? "")}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        )}
      </label>
    );
  }
  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    const next = [...selectedIds];
    [next[index], next[target]] = [next[target], next[index]];
    update({ variant_ids: next });
  }

  return (
    <div className="space-y-4 rounded-xl border p-3">
      <h3 className="text-sm font-bold">Настройки на каталога</h3>
      {field("Малък надпис", "eyebrow")}
      {field("Основно заглавие", "heading")}
      {field("Описание", "description")}
      {field("Текст на бутона", "button_text")}
      {field("Линк на бутона", "button_url")}
      <label className="block space-y-1">
        <span className="block text-xs font-semibold">
          Брой показвани модели
        </span>
        <input
          type="number"
          min={1}
          max={24}
          className={fieldClass}
          value={data.limit ?? 4}
          onChange={(e) =>
            update({
              limit: e.target.value === "" ? "" : Number(e.target.value),
            })
          }
        />
      </label>
      <div className="space-y-3 border-t pt-4">
        <h4 className="text-xs font-bold">
          Избрани модели ({selectedIds.length})
        </h4>
        <p className="text-[11px] leading-relaxed text-[#777]">
          Ако не избереш модели, сайтът показва първите модели от каталога. След
          избор ще показва само избраните, в посочения ред.
        </p>
        {loading ? (
          <p className="text-xs text-neutral-500">Зареждане на моделите...</p>
        ) : null}
        {error ? (
          <p className="text-xs text-red-600">
            Не успяхме да заредим продуктовия каталог. Провери API.
          </p>
        ) : null}
        {selected.map(({ id, choice }, index) => (
          <div
            key={id}
            className="flex items-center gap-2 rounded-lg border bg-[#fafaf9] p-2"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {choice ? choice.product.name : `Модел #${id}`}
              </p>
              <p className="truncate text-[11px] text-[#777]">
                {choice
                  ? `${choice.variant.name} · ${formatEURFromCents(choice.variant.price_cents)}`
                  : "Моделът не е намерен в каталога"}
              </p>
            </div>
            <button
              type="button"
              className={buttonClass}
              disabled={index === 0}
              title="Нагоре"
              onClick={() => move(index, -1)}
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              className={buttonClass}
              disabled={index === selectedIds.length - 1}
              title="Надолу"
              onClick={() => move(index, 1)}
            >
              <ArrowDown size={13} />
            </button>
            <button
              type="button"
              className={buttonClass}
              title="Премахни от началната страница"
              onClick={() =>
                update({ variant_ids: selectedIds.filter((x) => x !== id) })
              }
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        <select
          className={fieldClass}
          value={candidate}
          disabled={loading || error || available.length === 0}
          onChange={(e) => setCandidate(e.target.value)}
        >
          <option value="">Избери модел от каталога</option>
          {available.map(({ product, variant }) => (
            <option key={variant.id} value={variant.id}>
              {product.name} — {variant.name} (
              {formatEURFromCents(variant.price_cents)})
            </option>
          ))}
        </select>
        <button
          type="button"
          className={
            buttonClass + " flex w-full items-center justify-center gap-2"
          }
          disabled={!candidate}
          onClick={() => {
            const id = Number(candidate);
            if (!Number.isInteger(id) || selectedIds.includes(id)) return;
            update({ variant_ids: [...selectedIds, id] });
            setCandidate("");
          }}
        >
          <Plus size={14} /> Добави модел
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-[#777]">
        Снимките, имената и цените се редактират в продуктовия админ. Натисни
        „Запази секцията“, за да публикуваш избора.
      </p>
    </div>
  );
}
