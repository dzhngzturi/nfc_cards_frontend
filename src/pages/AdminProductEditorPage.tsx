import { resolveAssetUrl } from "@/utils/assetUrl";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useConfirmation } from "@/hooks/useConfirmation";
import { getApiValidationErrorMessage } from "../api/errors";
import { useEffect, useState } from "react";
import { useCatalogOperation } from "../hooks/useCatalogOperation";
import { isSafeCatalogReference, parseProductRoute } from "../features/catalog/validation";
import { emptyProduct, emptyVariant, productFormFromServer, variantFormFromServer, buildProductInput, buildVariantInput, loadCatalogEditor, type ProductForm, type VariantForm } from "../features/catalog/editor";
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
  getProductCategoryOptions,
  assertAdminProductResponse,
  getAdminProduct,
  getAdminVariants,
  saveAdminProduct,
  saveAdminVariant,
  deactivateAdminVariant,
  uploadCatalogImage,
  type ProductCategoryOption,
  type AdminVariant,
} from "../api/adminCatalog";

import { formatEURFromCents } from "../utils/formatPrice";
import CatalogPriceField from "../components/admin/CatalogPriceField";

const editorReaders = { categories: getProductCategoryOptions, product: getAdminProduct, variants: getAdminVariants };

export default function AdminProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  let productId: number | null;
  try { productId = parseProductRoute(id); }
  catch {
    return <div className="py-12 text-center text-sm text-red-600">
      Невалиден продукт. <Link className="underline" to="/dashboard/admin/products">Всички продукти</Link>
    </div>;
  }
  // Remount the entire editor (including drafts, modal and operation locks)
  // whenever the route changes. Old product data never belongs to a new route.
  return <ProductEditor key={productId ?? "new"} productId={productId} />;
}

function ProductEditor({ productId }: { productId: number | null }) {
  const navigate = useNavigate();
  const isEditing = productId !== null;
  const operation = useCatalogOperation();
  const confirmation = useConfirmation();
  const [categories, setCategories] = useState<ProductCategoryOption[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [variants, setVariants] = useState<AdminVariant[]>([]);
  const [variantForm, setVariantForm] = useState<VariantForm>(emptyVariant);
  const [editingVariantId, setEditingVariantId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingVariant, setSavingVariant] = useState(false);
  const [uploading, setUploading] = useState<"front" | "back" | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [variantLoadError, setVariantLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalogEditor(productId, editorReaders).then((result) => {
      if (controller.signal.aborted) return;
      setCategories(result.categories);
      setForm(result.form);
      setVariants(result.variants);
      setEditingVariantId(null);
      setVariantForm(emptyVariant());
      setLoadError(null);
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setLoadError(getApiValidationErrorMessage(error, "Продуктът не може да бъде зареден."));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [productId, attempt]);

  async function refreshVariants() {
    if (productId === null || !operation.isMounted()) return;
    try {
      const data = await getAdminVariants(productId);
      if (!operation.isMounted()) return;
      setVariants(data);
      setVariantLoadError(false);
    } catch {
      if (!operation.isMounted()) return;
      setVariantLoadError(true);
      toast.error("Промените не могат да бъдат проверени. Зареди вариантите отново.");
    }
  }

  async function retryVariants() {
    if (!operation.begin()) return;
    try { await refreshVariants(); }
    finally { operation.finish(); }
  }

  async function handleSaveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || loadError || !operation.begin()) return;
    setSaving(true);
    try {
      const payload = buildProductInput(form, categories);
      const saved = await saveAdminProduct(payload, productId ?? undefined);
      if (!operation.isMounted()) return;
      assertAdminProductResponse(saved, productId ?? undefined);
      toast.success("Продуктът е запазен.");
      if (!isEditing) {
        navigate(`/dashboard/admin/products/${saved.id}`, { replace: true });
      } else {
        setForm(productFormFromServer(saved));
      }
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."));
    } finally {
      if (operation.isMounted()) setSaving(false);
      operation.finish();
    }
  }

  function editVariant(variant: AdminVariant) {
    if (operation.isRunning() || variantLoadError || variant.product_id !== productId) return;
    setEditingVariantId(variant.id);
    setVariantForm(variantFormFromServer(variant));
  }

  function resetVariant() {
    setEditingVariantId(null);
    setVariantForm(emptyVariant());
  }

  async function handleSaveVariant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (productId === null || variantLoadError || !operation.begin()) return;
    setSavingVariant(true);
    try {
      const payload = buildVariantInput(variantForm, editingVariantId);
      await saveAdminVariant(productId, payload, editingVariantId ?? undefined);
      if (!operation.isMounted()) return;
      toast.success("Вариантът е запазен.");
      resetVariant();
      await refreshVariants();
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."));
    } finally {
      if (operation.isMounted()) setSavingVariant(false);
      operation.finish();
    }
  }

  async function handleDeactivateVariant(variant: AdminVariant, confirmed = false) {
    if (productId === null || variant.product_id !== productId || variantLoadError || operation.isRunning()) return;
    if (!confirmed) {
      confirmation.request(`Да деактивираме ли „${variant.name}“?`, () => handleDeactivateVariant(variant, true), true);
      return;
    }
    if (!operation.begin()) return;
    try {
      await deactivateAdminVariant(productId, variant.id);
      if (!operation.isMounted()) return;
      if (editingVariantId === variant.id) resetVariant();
      toast.success("Вариантът е деактивиран.");
      await refreshVariants();
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."));
    } finally { operation.finish(); }
  }

  async function handleImageUpload(file: File | undefined, side: "front" | "back") {
    if (!file || variantLoadError || !operation.begin()) return;
    setUploading(side);
    try {
      const url = await uploadCatalogImage(file, "product");
      if (!operation.isMounted()) return;
      setVariantForm((current) => ({ ...current, [side]: url }));
      toast.success("Изображението е качено.");
    } catch (error) {
      if (operation.isMounted()) toast.error(
        error instanceof Error && !("response" in error)
          ? error.message
          : getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      if (operation.isMounted()) setUploading(null);
      operation.finish();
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

  if (loadError) {
    return <div className="py-12 text-center text-sm">
      <p role="alert" className="mb-4 text-red-600">{loadError}</p>
      <button type="button" className="rounded-xl border px-4 py-2" onClick={() => {
        setLoading(true);
        setLoadError(null);
        setAttempt(value => value + 1);
      }}>Опитай отново</button>
      <Link className="ml-4 underline" to="/dashboard/admin/products">Всички продукти</Link>
    </div>;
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
        <fieldset disabled={operation.busy} className="min-w-0 space-y-5 border-0 p-0">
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

          <CatalogPriceField
            label="Основна цена (€) *"
            value={form.price}
            onChange={(price) => setForm((current) => ({ ...current, price }))}
            inputClass="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
            disabled={operation.busy}
          />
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
            disabled={operation.busy}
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
        </fieldset>
      </form>

      {productId !== null && (
        <section className="space-y-5 rounded-2xl border border-[#e9e9e6] bg-white p-5 sm:p-7">
          <div>
            <h2 className="text-lg font-bold">Варианти на продукта</h2>
            <p className="mt-1 text-sm text-[#777]">
              Добавяй варианти с отделни цени и изображения.
            </p>
          </div>

          {variantLoadError && (
            <div role="alert" className="rounded-xl border border-red-200 p-4 text-sm text-red-600">
              Вариантите не са актуални.
              <button type="button" disabled={operation.busy} className="ml-3 underline" onClick={() => void retryVariants()}>Зареди отново</button>
            </div>
          )}
          {!variantLoadError && variants.length > 0 && (
            <div className="divide-y divide-[#eee] rounded-xl border border-[#eee]">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="flex flex-wrap items-center gap-4 p-4"
                >
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg bg-[#f5f5f3]">
                    {isSafeCatalogReference(variant.images?.front) || isSafeCatalogReference(variant.images?.back) ? (
                      <img
                        src={resolveAssetUrl(isSafeCatalogReference(variant.images?.front) ? variant.images?.front : variant.images?.back)}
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
                    disabled={operation.busy || confirmation.modalProps.open}
                    onClick={() => editVariant(variant)}
                    className="rounded-lg border border-[#ddd] px-3 py-2 text-xs font-semibold"
                  >
                    Редактирай
                  </button>

                  {variant.is_active && (
                    <button
                      type="button"
                      disabled={operation.busy || confirmation.modalProps.open}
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
            <fieldset disabled={operation.busy || variantLoadError || confirmation.modalProps.open} className="min-w-0 space-y-5 border-0 p-0">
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
                  required={editingVariantId === null}
                  value={variantForm.slug}
                  onChange={(event) =>
                    setVariantForm({
                      ...variantForm,
                      slug: event.target.value,
                    })
                  }
                  placeholder={editingVariantId === null ? "Например: black-card" : "Запази текущия slug при празно поле"}
                  className="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3"
                />
              </label>

              <CatalogPriceField
                label="Цена (€) *"
                value={variantForm.price}
                onChange={(price) => setVariantForm((current) => ({ ...current, price }))}
                inputClass="w-full rounded-xl border border-[#ddd] bg-white px-4 py-3"
                disabled={operation.busy || variantLoadError}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(["front", "back"] as const).map((side) => (
                <div key={side}>
                  <p className="mb-2 text-sm font-semibold">
                    {side === "front" ? "Предна снимка" : "Задна снимка"}
                  </p>

                  {isSafeCatalogReference(variantForm[side]) && (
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
                      disabled={operation.busy}
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        void handleImageUpload(file, side);
                      }}
                    />
                  </label>
                  {variantForm[side] && (
                    <button type="button" className="ml-3 text-xs font-semibold text-red-600"
                      onClick={() => setVariantForm(current => ({ ...current, [side]: "" }))}>
                      Премахни снимката
                    </button>
                  )}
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
                disabled={operation.busy || variantLoadError}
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
            </fieldset>
          </form>
        </section>
      )}
    </div>
  );
}
