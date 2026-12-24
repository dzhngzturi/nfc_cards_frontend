import { resolveAssetUrl } from "@/utils/assetUrl";
import { useCatalogCollection } from "../hooks/useCatalogCollection";
import { useCatalogOperation } from "../hooks/useCatalogOperation";
import { isSafeCatalogReference, moveCatalogItem, optionalCatalogSlug, requiredCatalogText } from "../features/catalog/validation";
import ConfirmModal from "../components/ui/ConfirmModal";
import { getApiValidationErrorMessage } from "../api/errors";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FolderTree,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  deleteAdminCategory,
  getAdminCategories,
  reorderAdminCategories,
  saveAdminCategory,
  setAdminCategoryActive,
  uploadCatalogImage,
  type AdminCategory,
  type CategoryInput,
} from "../api/adminCatalog";

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  is_active: boolean;
};

const emptyForm = (): CategoryForm => ({
  name: "",
  slug: "",
  description: "",
  image_url: "",
  is_active: true,
});

export default function AdminCategoriesPage() {
  const collection = useCatalogCollection(getAdminCategories);
  const categories = collection.data ?? [];
  const operation = useCatalogOperation();
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editorOpen, setEditorOpen] = useState(false);

  async function retry() {
    if (!operation.begin()) return;
    try { await collection.reload(); } finally { operation.finish(); }
  }

  function openCreate() {
    if (collection.status !== "ready" || operation.isRunning() || deleteTarget) return;
    setEditing(null);
    setForm(emptyForm());
    setEditorOpen(true);
  }

  function openEdit(category: AdminCategory) {
    if (collection.status !== "ready" || operation.isRunning() || deleteTarget) return;
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image_url: category.image_url ?? "",
      is_active: category.is_active,
    });
    setEditorOpen(true);
  }

  function closeEditor() {
    if (operation.isRunning()) return;
    setEditorOpen(false);
    setEditing(null);
    setForm(emptyForm());
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (collection.status !== "ready" || !editorOpen || !operation.begin()) return;
    setSaving(true);
    try {
      const slug = optionalCatalogSlug(form.slug);
      const payload: CategoryInput = {
        name: requiredCatalogText(form.name, "име на категорията", 255),
        ...(slug ? { slug } : {}),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        is_active: form.is_active,
      };
      await saveAdminCategory(payload, editing?.id);
      if (!operation.isMounted()) return;
      toast.success(editing ? "Категорията е обновена." : "Категорията е добавена.");
      setEditorOpen(false);
      setEditing(null);
      setForm(emptyForm());
      await collection.reload();
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."));
    } finally {
      if (operation.isMounted()) setSaving(false);
      operation.finish();
    }
  }

  async function handleUpload(file?: File) {
    if (!file || !editorOpen || !operation.begin()) return;
    setUploading(true);
    try {
      const url = await uploadCatalogImage(file, "category");
      if (!operation.isMounted()) return;
      setForm(current => ({ ...current, image_url: url }));
      toast.success("Снимката е качена.");
    } catch (error) {
      if (operation.isMounted()) toast.error(error instanceof Error && !("response" in error)
        ? error.message : getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."));
    } finally {
      if (operation.isMounted()) setUploading(false);
      operation.finish();
    }
  }

  async function handleDelete(category: AdminCategory) {
    if (collection.status !== "ready" || !operation.begin()) return;
    try {
      await deleteAdminCategory(category.id);
      if (!operation.isMounted()) return;
      toast.success("Категорията е изтрита.");
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Категорията не може да бъде изтрита."));
    } finally {
      if (operation.isMounted()) {
        setDeleteTarget(null);
        await collection.reload();
      }
      operation.finish();
    }
  }

  async function handleToggle(category: AdminCategory) {
    if (collection.status !== "ready" || editorOpen || deleteTarget || !operation.begin()) return;
    try {
      await setAdminCategoryActive(category.id, !category.is_active);
      if (operation.isMounted()) toast.success("Статусът е обновен.");
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Статусът не може да бъде обновен."));
    } finally {
      if (operation.isMounted()) await collection.reload();
      operation.finish();
    }
  }

  async function moveCategory(index: number, direction: -1 | 1) {
    if (collection.status !== "ready" || editorOpen || deleteTarget || !operation.begin()) return;
    try {
      const updated = moveCatalogItem(categories, index, direction);
      if (!updated) return;
      await reorderAdminCategories(updated.map(item => item.id));
      if (operation.isMounted()) toast.success("Подредбата е запазена.");
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Подредбата не може да бъде запазена."));
    } finally {
      if (operation.isMounted()) await collection.reload();
      operation.finish();
    }
  }

  const listBusy = operation.busy || editorOpen || deleteTarget !== null;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[#888]">
            <FolderTree size={15} />
            Каталог
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Категории
          </h1>
          <p className="mt-2 text-sm text-[#777]">
            Управление на категориите в продуктовия каталог.
          </p>
        </div>

        <button
          type="button"
          disabled={collection.status !== "ready" || listBusy}
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#111] px-4 py-3 text-sm font-semibold text-white hover:bg-[#333]"
        >
          <Plus size={17} />
          Нова категория
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9e9e6] bg-white">
        {collection.status === "loading" ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-[#777]">
            <Loader2 size={18} className="animate-spin" />
            Зареждане...
          </div>
        ) : collection.status === "error" ? (
          <div className="p-12 text-center text-sm">
            <p role="alert" className="mb-3 text-red-600">{collection.error}</p>
            <button type="button" disabled={operation.busy} className="rounded-xl border px-4 py-2" onClick={() => void retry()}>Опитай отново</button>
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <FolderTree size={34} className="text-[#aaa]" />
            <h2 className="mt-4 font-semibold">Няма категории</h2>
            <p className="mt-2 text-sm text-[#777]">
              Добави първата категория в каталога.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#efefed]">
            {categories.map((category, index) => (
              <div
                key={category.id}
                className="flex flex-wrap items-center gap-4 p-4 sm:p-5"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f5f3]">
                  {isSafeCatalogReference(category.image_url) ? (
                    <img
                      src={resolveAssetUrl(category.image_url)}
                      alt={category.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FolderTree size={23} className="text-[#aaa]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{category.name}</h3>
                  <p className="mt-1 text-xs text-[#999]">/{category.slug}</p>
                  <p className="mt-1 text-xs text-[#777]">
                    {category.products_count ?? 0} продукта
                  </p>
                </div>

                <button
                  type="button"
                  disabled={listBusy}
                  onClick={() => void handleToggle(category)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    category.is_active
                      ? "bg-green-50 text-green-700"
                      : "bg-[#f3f3f1] text-[#777]"
                  }`}
                >
                  {category.is_active ? "Активна" : "Неактивна"}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={listBusy || index === 0}
                    onClick={() => void moveCategory(index, -1)}
                    aria-label="Премести нагоре"
                    className="rounded-lg p-2 hover:bg-[#f5f5f3] disabled:opacity-30"
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    type="button"
                    disabled={listBusy || index === categories.length - 1}
                    onClick={() => void moveCategory(index, 1)}
                    aria-label="Премести надолу"
                    className="rounded-lg p-2 hover:bg-[#f5f5f3] disabled:opacity-30"
                  >
                    <ArrowDown size={17} />
                  </button>
                  <button
                    type="button"
                    disabled={listBusy}
                    onClick={() => openEdit(category)}
                    aria-label="Редактирай"
                    className="rounded-lg p-2 hover:bg-[#f5f5f3]"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    type="button"
                    disabled={listBusy}
                    onClick={() => { if (!operation.isRunning()) setDeleteTarget(category); }}
                    aria-label="Изтрий"
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? "Редактиране на категория" : "Нова категория"}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editing ? "Редактиране на категория" : "Нова категория"}
              </h2>
              <button
                type="button"
                disabled={operation.busy}
                onClick={closeEditor}
                aria-label="Затвори"
                className="rounded-lg p-2 hover:bg-[#f5f5f3]"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSave(event)}
              className="space-y-5"
            >
              <fieldset disabled={operation.busy} className="min-w-0 space-y-5 border-0 p-0">
              <div>
                <label
                  htmlFor="category-name"
                  className="mb-2 block text-sm font-semibold"
                >
                  Име на категорията
                </label>
                <input
                  id="category-name"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
                  placeholder="Например: NFC визитки"
                />
              </div>

              <div>
                <label
                  htmlFor="category-slug"
                  className="mb-2 block text-sm font-semibold"
                >
                  Slug
                </label>
                <input
                  id="category-slug"
                  value={form.slug}
                  onChange={(event) =>
                    setForm({ ...form, slug: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
                  placeholder="Автоматично при празно поле"
                />
              </div>

              <div>
                <label
                  htmlFor="category-description"
                  className="mb-2 block text-sm font-semibold"
                >
                  Описание
                </label>
                <textarea
                  id="category-description"
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  className="w-full resize-none rounded-xl border border-[#ddd] px-4 py-3 outline-none focus:border-[#111]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Снимка на категорията
                </label>

                {isSafeCatalogReference(form.image_url) && (
                  <img
                    src={resolveAssetUrl(form.image_url)}
                    alt="Преглед"
                    className="mb-3 h-40 w-full rounded-xl bg-[#f5f5f3] object-contain"
                  />
                )}

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#ddd] px-4 py-3 text-sm font-semibold hover:bg-[#f5f5f3]">
                  {uploading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <ImagePlus size={17} />
                  )}
                  {uploading ? "Качване..." : "Избери снимка"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={operation.busy}
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      void handleUpload(file);
                    }}
                  />
                </label>

                {form.image_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_url: "" })}
                    className="ml-3 text-xs font-semibold text-red-600"
                  >
                    Премахни снимката
                  </button>
                )}
              </div>

              <label className="flex items-center gap-3 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm({ ...form, is_active: event.target.checked })
                  }
                  className="h-4 w-4 accent-[#111]"
                />
                Активна категория
              </label>

              <div className="flex justify-end gap-3 border-t border-[#eee] pt-5">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="rounded-xl border border-[#ddd] px-5 py-3 text-sm font-semibold"
                >
                  Отказ
                </button>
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
                  Запази
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={deleteTarget !== null}
        title="Изтриване на категория"
        description={`Да изтрием ли категория „${deleteTarget?.name ?? ""}“? Категорията трябва да няма продукти.`}
        confirmText="Изтрий"
        danger
        loading={operation.busy}
        onClose={() => { if (!operation.isRunning()) setDeleteTarget(null); }}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget);
        }}
      />
    </div>
  );
}
