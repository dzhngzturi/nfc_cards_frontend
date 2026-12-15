import { resolveAssetUrl } from "@/utils/assetUrl";
import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Link2,
  Plus,
  Trash2,
  Video,
  ListChecks,
  Type,
} from "lucide-react";
import MediaUploader from "./MediaUploader";

type FeaturedProduct = {
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  image: string;
  video: string;
  features: string[];
};

type FeaturedContent = {
  eyebrow?: string;
  title?: string;
  products?: FeaturedProduct[];
  primary_button?: string;
  secondary_button?: string;
  secondary_href?: string;
  [key: string]: unknown;
};

type Props = {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
};

const inputClass =
  "w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10";
const smallButton =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50";

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-neutral-700">
        {label}
      </span>
      <input
        className={inputClass}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Panel({
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition hover:bg-neutral-50"
      >
        <span className="flex min-w-0 items-center gap-2 text-xs font-bold text-neutral-900">
          <span className="text-emerald-600">{icon}</span>
          {title}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-neutral-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-3 border-t border-neutral-100 p-3">
          {children}
        </div>
      )}
    </div>
  );
}

export default function FeaturedProductsEditor({ content, onChange }: Props) {
  const data = content as FeaturedContent;
  const products: FeaturedProduct[] = Array.isArray(data.products)
    ? data.products
    : [];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (expandedIndex !== null && expandedIndex >= products.length) {
    setExpandedIndex(null);
  }

  function update(patch: Partial<FeaturedContent>) {
    onChange({ ...content, ...patch });
  }

  function updateProduct(index: number, patch: Partial<FeaturedProduct>) {
    update({
      products: products.map((product, i) =>
        i === index ? { ...product, ...patch } : product,
      ),
    });
  }

  function removeProduct(index: number) {
    update({ products: products.filter((_, i) => i !== index) });
    setExpandedIndex((current) => {
      if (current === null || current === index) return null;
      return current > index ? current - 1 : current;
    });
  }

  function addProduct() {
    update({
      products: [
        ...products,
        {
          title: "Нов продукт",
          eyebrow: "",
          description: "",
          href: "",
          image: "",
          video: "",
          features: [],
        },
      ],
    });
    setExpandedIndex(products.length);
  }

  return (
    <div className="space-y-3 text-neutral-900">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold">Съдържание на секцията</h3>
          <p className="mt-1 text-xs leading-5 text-neutral-500">
            Отвори само елемента, който искаш да редактираш.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
          {products.length} продукта
        </span>
      </div>

      <Panel title="Основни текстове" icon={<Type size={16} />}>
        <TextField
          label="Малък надпис"
          value={data.eyebrow ?? ""}
          onChange={(value) => update({ eyebrow: value })}
        />
        <TextField
          label="Заглавие"
          value={data.title ?? ""}
          onChange={(value) => update({ title: value })}
        />
      </Panel>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-3 py-3">
          <div>
            <p className="text-xs font-extrabold">
              Продукти ({products.length})
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              Избери продукт за редактиране
            </p>
          </div>
          <button
            type="button"
            onClick={addProduct}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <Plus size={14} /> Добави
          </button>
        </div>

        <div className="space-y-2 p-2.5">
          {products.length === 0 && (
            <p className="rounded-lg bg-neutral-50 p-4 text-center text-xs text-neutral-500">
              Все още няма добавени продукти.
            </p>
          )}
          {products.map((product, index) => {
            const isExpanded = expandedIndex === index;
            return (
              <div
                key={index}
                className={`overflow-hidden rounded-xl border transition-colors ${
                  isExpanded
                    ? "border-emerald-300 bg-emerald-50/30"
                    : "border-neutral-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-2 p-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedIndex(isExpanded ? null : index)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-left hover:bg-neutral-50"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                      {product.image ? (
                        <img
                          src={resolveAssetUrl(product.image)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon size={19} className="text-neutral-400" />
                      )}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold">
                        {product.title || `Продукт ${index + 1}`}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-neutral-500">
                        {product.eyebrow || `Продукт ${index + 1}`} ·{" "}
                        {product.features?.length ?? 0} предимства
                      </span>
                    </span>
                    {isExpanded ? (
                      <ChevronDown
                        size={16}
                        className="shrink-0 text-emerald-600"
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
                    aria-label={`Изтрий ${product.title || `продукт ${index + 1}`}`}
                    title="Премахни продукта"
                    onClick={() => removeProduct(index)}
                    className="rounded-lg border border-neutral-200 p-2 text-neutral-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {isExpanded && (
                  <div className="space-y-2.5 border-t border-emerald-200 bg-[#fafcfb] p-2.5">
                    <Panel
                      title="Текстове"
                      icon={<Type size={15} />}
                      defaultOpen
                    >
                      <TextField
                        label="Име на продукта"
                        value={product.title ?? ""}
                        onChange={(value) =>
                          updateProduct(index, { title: value })
                        }
                      />
                      <TextField
                        label="Малък надпис"
                        value={product.eyebrow ?? ""}
                        onChange={(value) =>
                          updateProduct(index, { eyebrow: value })
                        }
                      />
                      <label className="block space-y-1.5">
                        <span className="block text-xs font-semibold text-neutral-700">
                          Описание
                        </span>
                        <textarea
                          rows={3}
                          className={inputClass}
                          value={product.description ?? ""}
                          onChange={(event) =>
                            updateProduct(index, {
                              description: event.target.value,
                            })
                          }
                        />
                      </label>
                    </Panel>

                    <Panel title="Снимка" icon={<ImageIcon size={15} />}>
                      <MediaUploader
                        label="Снимка на продукта"
                        value={product.image ?? ""}
                        onChange={(url) => updateProduct(index, { image: url })}
                      />
                    </Panel>

                    <Panel title="Видео" icon={<Video size={15} />}>
                      <TextField
                        label="Видео (URL или път)"
                        value={product.video ?? ""}
                        onChange={(value) =>
                          updateProduct(index, { video: value })
                        }
                      />
                    </Panel>

                    <Panel
                      title={`Предимства (${product.features?.length ?? 0})`}
                      icon={<ListChecks size={15} />}
                    >
                      {(product.features ?? []).map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex gap-2">
                          <input
                            aria-label={`Предимство ${featureIndex + 1}`}
                            className={inputClass}
                            value={feature}
                            onChange={(event) => {
                              const next = [...(product.features ?? [])];
                              next[featureIndex] = event.target.value;
                              updateProduct(index, { features: next });
                            }}
                          />
                          <button
                            type="button"
                            title="Премахни предимството"
                            aria-label={`Премахни предимство ${featureIndex + 1}`}
                            className={smallButton}
                            onClick={() =>
                              updateProduct(index, {
                                features: (product.features ?? []).filter(
                                  (_, i) => i !== featureIndex,
                                ),
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className={`${smallButton} w-full`}
                        onClick={() =>
                          updateProduct(index, {
                            features: [...(product.features ?? []), ""],
                          })
                        }
                      >
                        <Plus size={14} /> Добави предимство
                      </button>
                    </Panel>

                    <Panel title="Линк" icon={<Link2 size={15} />}>
                      <TextField
                        label="Линк към продукта"
                        value={product.href ?? ""}
                        onChange={(value) =>
                          updateProduct(index, { href: value })
                        }
                      />
                    </Panel>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Panel title="Бутони на секцията" icon={<Link2 size={16} />}>
        <TextField
          label="Основен бутон"
          value={data.primary_button ?? ""}
          onChange={(value) => update({ primary_button: value })}
        />
        <TextField
          label="Втори бутон"
          value={data.secondary_button ?? ""}
          onChange={(value) => update({ secondary_button: value })}
        />
        <TextField
          label="Линк на втория бутон"
          value={data.secondary_href ?? ""}
          onChange={(value) => update({ secondary_href: value })}
        />
      </Panel>
    </div>
  );
}
