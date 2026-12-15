import { resolveAssetUrl } from "@/utils/assetUrl";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useConfirmation } from "@/hooks/useConfirmation";
import { getApiValidationErrorMessage } from "../api/errors";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdminCategories,
  getAdminProduct,
  getAdminVariants,
  saveAdminProduct,
  saveAdminVariant,
  deactivateAdminVariant,
  uploadCatalogImage,
  type AdminCategory,
  type AdminVariant,
  type ProductInput,
  type VariantInput,
} from "../api/adminCatalog";

import {
  decimalToCents,
  centsToDecimal,
  formatEURFromCents,
} from "../utils/formatPrice";

type ProductForm = {
  name: string;
  slug: string;
  description: string;
  price: string;
  type: string;
  category_id: string;
  is_active: boolean;
};

type VariantForm = {
  name: string;
  slug: string;
  price: string;
  is_active: boolean;
  is_custom_design: boolean;
  front: string;
  back: string;
};

const emptyProduct = (): ProductForm => ({
  name: "",
  slug: "",
  description: "",
  price: "0",
  type: "single_card",
  category_id: "",
  is_active: true,
});

const emptyVariant = (): VariantForm => ({
  name: "",
  slug: "",
  price: "0",
  is_active: true,
  is_custom_design: false,
  front: "",
  back: "",
});

export default function AdminProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const productId = id ? Number(id) : null;
  const isEditing = productId !== null;

  const confirmation = useConfirmation();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [variants, setVariants] = useState<AdminVariant[]>([]);
  const [variantForm, setVariantForm] = useState<VariantForm>(emptyVariant);
  const [editingVariantId, setEditingVariantId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingVariant, setSavingVariant] = useState(false);
  const [uploading, setUploading] = useState<"front" | "back" | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      try {
        const categoryData = await getAdminCategories();

        if (cancelled) return;
        setCategories(categoryData);

        if (productId !== null) {
          if (!Number.isInteger(productId) || productId <= 0) {
            throw new Error("Невалиден продукт.");
          }

          const [product, variantData] = await Promise.all([
            getAdminProduct(productId),
            getAdminVariants(productId),
          ]);

          if (cancelled) return;

          setForm({
            name: product.name,
            slug: product.slug,
            description: product.description ?? "",
            price: centsToDecimal(product.price_cents),
            type: product.type,
            category_id: product.category_id ? String(product.category_id) : "",
            is_active: product.is_active,
          });

          setVariants(variantData);
        } else {
          setForm(emptyProduct());
          setVariants([]);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            getApiValidationErrorMessage(
              error,
              "Възникна грешка. Опитай отново.",
            ),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  async function refreshVariants() {
    if (!productId) return;
    const data = await getAdminVariants(productId);
    setVariants(data);
  }

  async function handleSaveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cents = decimalToCents(form.price);

    if (!form.name.trim()) {
      toast.error("Въведи име на продукта.");
      return;
    }

    if (!Number.isSafeInteger(cents) || cents < 0) {
      toast.error("Въведи валидна цена.");
      return;
    }

    const payload: ProductInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price_cents: cents,
      type: form.type.trim(),
      category_id: form.category_id ? Number(form.category_id) : null,
      is_active: form.is_active,
    };

    if (form.slug.trim()) {
      payload.slug = form.slug.trim();
    }

    setSaving(true);

    try {
      const saved = await saveAdminProduct(payload, productId ?? undefined);
      toast.success("Продуктът е запазен.");

      if (!isEditing) {
        navigate(`/dashboard/admin/products/${saved.id}`, {
          replace: true,
        });
      }
    } catch (error) {
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      setSaving(false);
    }
  }

  function editVariant(variant: AdminVariant) {
    setEditingVariantId(variant.id);
    setVariantForm({
      name: variant.name,
      slug: variant.slug,
      price: centsToDecimal(variant.price_cents),
      is_active: variant.is_active,
      is_custom_design: variant.is_custom_design,
      front: variant.images?.front ?? "",
      back: variant.images?.back ?? "",
    });
  }

  function resetVariant() {
    setEditingVariantId(null);
    setVariantForm(emptyVariant());
  }

  async function handleSaveVariant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!productId) return;

    const cents = decimalToCents(variantForm.price);

    if (!variantForm.name.trim()) {
      toast.error("Въведи име на варианта.");
      return;
    }

    if (!Number.isSafeInteger(cents) || cents < 0) {
      toast.error("Въведи валидна цена.");
      return;
    }

    const payload: VariantInput = {
      name: variantForm.name.trim(),
      price_cents: cents,
      is_active: variantForm.is_active,
      is_custom_design: variantForm.is_custom_design,
      images:
        variantForm.front || variantForm.back
          ? {
              front: variantForm.front,
              back: variantForm.back,
            }
          : null,
    };

    if (variantForm.slug.trim()) {
      payload.slug = variantForm.slug.trim();
    }

    setSavingVariant(true);

    try {
      await saveAdminVariant(productId, payload, editingVariantId ?? undefined);

      toast.success("Вариантът е запазен.");
      resetVariant();
      await refreshVariants();
    } catch (error) {
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      setSavingVariant(false);
    }
  }

  async function handleDeactivateVariant(
    variant: AdminVariant,
    confirmed = false,
  ) {
    if (!productId) return;

    if (!confirmed) {
      confirmation.request(
        `Да деактивираме ли „${variant.name}“?`,
        () => handleDeactivateVariant(variant, true),
        true,
      );
      return;
    }

    try {
      await deactivateAdminVariant(productId, variant.id);
      toast.success("Вариантът е деактивиран.");
      await refreshVariants();
    } catch (error) {
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    }
  }

  async function handleImageUpload(
    file: File | undefined,
    side: "front" | "back",
  ) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Избери JPG, PNG или WebP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Максималният размер е 5 MB.");
      return;
    }

    setUploading(side);

    try {
      const url = await uploadCatalogImage(file, "product");
      setVariantForm((current) => ({ ...current, [side]: url }));
      toast.success("Изображението е качено.");
    } catch (error) {
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      setUploading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#777]">
        <Loader2 size={20} className="animate-spin" />
        Зареждане...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <ConfirmModal {...confirmation.modalProps} />
      <div>
        <Link
          to="/dashboard/admin/products"
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#777] hover:text-[#111]"
        >
          <ArrowLeft size={17} />
          Всички продукти
        </Link>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {isEditing ? "Редактиране на продукт" : "Нов продукт"}
        </h1>

        <p className="mt-2 text-sm text-[#777]">
          Основна информация, категории, цени и варианти.
        </p>
      </div>

      <form
        onSubmit={(event) => void handleSaveProduct(event)}
        className="space-y-5 rounded-2xl border border-[#e9e9e6] bg-white p-5 sm:p-7"
      >
        <h2 className="text-lg font-bold">Информация за продукта</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-semibold">
            <span>Име *</span>
            <input
              required
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
            />
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Slug</span>
            <input
              value={form.slug}
              onChange={(event) =>
                setForm({ ...form, slug: event.target.value })
              }
              placeholder="Автоматично при празно поле"
              className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
            />
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Категория</span>
            <select
              value={form.category_id}
              onChange={(event) =>
                setForm({ ...form, category_id: event.target.value })
              }
              className="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3 outline-none focus:border-[#111]"
            >
              <option value="">Без категория</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Тип продукт *</span>
            <input
              required
              value={form.type}
              onChange={(event) =>
                setForm({ ...form, type: event.target.value })
              }
              className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
            />
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Основна цена (€) *</span>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
              className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
            />
          </label>
        </div>

        <label className="block space-y-2 text-sm font-semibold">
          <span>Описание</span>
          <textarea
            rows={4}
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            className="w-full resize-none rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
          />
        </label>

        <label className="flex items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) =>
              setForm({ ...form, is_active: event.target.checked })
            }
            className="h-4 w-4 accent-[#111]"
          />
          Активен продукт
        </label>

        <div className="flex justify-end border-t border-[#eee] pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#111] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            Запази продукта
          </button>
        </div>
      </form>

      {productId !== null && (
        <section className="space-y-5 rounded-2xl border border-[#e9e9e6] bg-white p-5 sm:p-7">
          <div>
            <h2 className="text-lg font-bold">Варианти на продукта</h2>
            <p className="mt-1 text-sm text-[#777]">
              Добавяй варианти с отделни цени и изображения.
            </p>
          </div>

          {variants.length > 0 && (
            <div className="divide-y divide-[#eee] rounded-xl border border-[#eee]">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="flex flex-wrap items-center gap-4 p-4"
                >
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg bg-[#f5f5f3]">
                    {variant.images?.front ? (
                      <img
                        src={resolveAssetUrl(variant.images.front)}
                        alt={variant.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <ImagePlus size={20} className="text-[#aaa]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{variant.name}</p>
                    <p className="mt-1 text-xs text-[#777]">
                      {formatEURFromCents(variant.price_cents)}
                      {" · "}
                      {variant.is_active ? "Активен" : "Неактивен"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => editVariant(variant)}
                    className="rounded-lg border border-[#ddd] px-3 py-2 text-xs font-semibold"
                  >
                    Редактирай
                  </button>

                  {variant.is_active && (
                    <button
                      type="button"
                      onClick={() => void handleDeactivateVariant(variant)}
                      aria-label="Деактивирай вариант"
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(event) => void handleSaveVariant(event)}
            className="space-y-5 rounded-xl bg-[#f7f7f5] p-5"
          >
            <h3 className="font-bold">
              {editingVariantId ? "Редактиране на вариант" : "Нов вариант"}
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-semibold">
                <span>Име *</span>
                <input
                  required
                  value={variantForm.name}
                  onChange={(event) =>
                    setVariantForm({
                      ...variantForm,
                      name: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3"
                />
              </label>

              <label className="space-y-2 text-sm font-semibold">
                <span>Slug</span>
                <input
                  value={variantForm.slug}
                  onChange={(event) =>
                    setVariantForm({
                      ...variantForm,
                      slug: event.target.value,
                    })
                  }
                  placeholder="Автоматично при празно поле"
                  className="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3"
                />
              </label>

              <label className="space-y-2 text-sm font-semibold">
                <span>Цена (€) *</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={variantForm.price}
                  onChange={(event) =>
                    setVariantForm({
                      ...variantForm,
                      price: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(["front", "back"] as const).map((side) => (
                <div key={side}>
                  <p className="mb-2 text-sm font-semibold">
                    {side === "front" ? "Предна снимка" : "Задна снимка"}
                  </p>

                  {variantForm[side] && (
                    <img
                      src={resolveAssetUrl(variantForm[side])}
                      alt={side}
                      className="mb-3 h-36 w-full rounded-xl bg-white object-contain"
                    />
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#ddd] bg-white px-4 py-3 text-sm font-semibold">
                    {uploading === side ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <ImagePlus size={17} />
                    )}
                    Качи снимка
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading !== null}
                      className="hidden"
                      onChange={(event) =>
                        void handleImageUpload(event.target.files?.[0], side)
                      }
                    />
                  </label>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={variantForm.is_active}
                onChange={(event) =>
                  setVariantForm({
                    ...variantForm,
                    is_active: event.target.checked,
                  })
                }
              />
              Активен вариант
            </label>

            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={variantForm.is_custom_design}
                onChange={(event) =>
                  setVariantForm({
                    ...variantForm,
                    is_custom_design: event.target.checked,
                  })
                }
              />
              Позволява персонализиран дизайн
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingVariant || uploading !== null}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {savingVariant ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : editingVariantId ? (
                  <Save size={17} />
                ) : (
                  <Plus size={17} />
                )}
                {editingVariantId ? "Запази варианта" : "Добави вариант"}
              </button>

              {editingVariantId && (
                <button
                  type="button"
                  onClick={resetVariant}
                  className="rounded-xl border border-[#ddd] px-5 py-3 text-sm font-semibold"
                >
                  Отказ
                </button>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
