import { resolveAssetUrl } from "@/utils/assetUrl";
import { useCatalogCollection } from "../hooks/useCatalogCollection";
import { useCatalogOperation } from "../hooks/useCatalogOperation";
import { canReorderProducts, isSafeCatalogReference, moveCatalogItem } from "../features/catalog/validation";
import { formatPrice } from "../utils/formatPrice";
import { getApiValidationErrorMessage } from "../api/errors";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Eye,
  EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getProductCategoryOptions,
  getAdminProducts,
  reorderAdminProducts,
  activateAdminProduct,
  deactivateAdminProduct,
  type AdminProduct,
} from "../api/adminCatalog";

async function loadProducts() {
  const [products, categories] = await Promise.all([getAdminProducts(), getProductCategoryOptions()]);
  return { products, categories };
}

export default function AdminProductsPage() {
  const collection = useCatalogCollection(loadProducts);
  const operation = useCatalogOperation();
  const products = collection.data?.products ?? [];
  const categories = collection.data?.categories ?? [];
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const canReorder = canReorderProducts(search, categoryId);
  const query = search.trim().toLocaleLowerCase();
  const filtered = products.filter(product =>
    (!query || product.name.toLocaleLowerCase().includes(query) || product.slug.toLocaleLowerCase().includes(query)) &&
    (!categoryId || String(product.category_id ?? "") === categoryId)
  );

  async function retry() {
    if (!operation.begin()) return;
    try { await collection.reload(); } finally { operation.finish(); }
  }

  async function toggleProduct(product: AdminProduct) {
    if (collection.status !== "ready" || !operation.begin()) return;
    try {
      if (product.is_active) await deactivateAdminProduct(product.id);
      else await activateAdminProduct(product.id);
      if (operation.isMounted()) toast.success("Статусът е обновен.");
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Статусът не може да бъде обновен."));
    } finally {
      if (operation.isMounted()) await collection.reload();
      operation.finish();
    }
  }

  async function moveProduct(index: number, direction: -1 | 1) {
    if (collection.status !== "ready" || !canReorder || !operation.begin()) return;
    try {
      const updated = moveCatalogItem(products, index, direction);
      if (!updated) return;
      await reorderAdminProducts(updated.map(item => item.id));
      if (operation.isMounted()) toast.success("Подредбата е запазена.");
    } catch (error) {
      if (operation.isMounted()) toast.error(getApiValidationErrorMessage(error, "Подредбата не може да бъде запазена."));
    } finally {
      // Check the server even after an uncertain network failure. Never roll
      // back a confirmed server write merely because its refresh failed.
      if (operation.isMounted()) await collection.reload();
      operation.finish();
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[#888]">
            <Package size={15} />
            Каталог
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Продукти
          </h1>

          <p className="mt-2 text-sm text-[#777]">
            Управление на продуктите, цените и наличните варианти.
          </p>
        </div>

        <Link
          to="/dashboard/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#111] px-4 py-3 text-sm font-semibold text-white hover:bg-[#333]"
        >
          <Plus size={17} />
          Нов продукт
        </Link>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-[#e9e9e6] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Търси продукт..."
            className="w-full rounded-xl border border-[#ddd] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#111]"
          />
        </div>

        <select
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="min-w-[190px] rounded-xl border border-[#ddd] bg-white px-4 py-3 text-sm outline-none focus:border-[#111]"
        >
          <option value="">Всички категории</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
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
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <Package size={34} className="text-[#aaa]" />
            <h2 className="mt-4 font-semibold">
              {products.length === 0
                ? "Все още няма продукти"
                : "Няма намерени продукти"}
            </h2>
            <p className="mt-2 text-sm text-[#777]">
              {products.length === 0
                ? "Добави първия продукт в каталога."
                : "Промени търсенето или избраната категория."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#efefed]">
            {filtered.map((product, index) => {
              const firstImage = product.variants.flatMap(variant => [variant.images?.front, variant.images?.back])
                .find(isSafeCatalogReference);

              const firstVariant = product.variants[0];
              const price = firstVariant?.price_cents ?? product.price_cents;

              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center gap-4 p-4 sm:p-5"
                >
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f5f3]">
                    {firstImage ? (
                      <img
                        src={resolveAssetUrl(firstImage)}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Package size={25} className="text-[#aaa]" />
                    )}
                  </div>

                  <div className="min-w-[160px] flex-1">
                    <h3 className="font-semibold">{product.name}</h3>
                    <p className="mt-1 text-xs text-[#999]">/{product.slug}</p>
                    <p className="mt-1 text-xs text-[#777]">
                      {product.category?.name ?? "Без категория"}
                      {" · "}
                      {product.variants.length} варианта
                    </p>
                  </div>

                  <div className="min-w-[100px]">
                    <p className="text-sm font-bold">{formatPrice(price)}</p>
                  </div>

                  <button
                    type="button"
                    disabled={operation.busy}
                    onClick={() => void toggleProduct(product)}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                      product.is_active
                        ? "bg-green-50 text-green-700"
                        : "bg-[#f3f3f1] text-[#777]"
                    }`}
                  >
                    {product.is_active ? (
                      <Eye size={14} />
                    ) : (
                      <EyeOff size={14} />
                    )}
                    {product.is_active ? "Активен" : "Неактивен"}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!canReorder || operation.busy || index === 0}
                      onClick={() => void moveProduct(index, -1)}
                      aria-label="Премести нагоре"
                      className="rounded-lg p-2 hover:bg-[#f5f5f3] disabled:opacity-30"
                    >
                      <ArrowUp size={17} />
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canReorder ||
                        operation.busy ||
                        index === filtered.length - 1
                      }
                      onClick={() => void moveProduct(index, 1)}
                      aria-label="Премести надолу"
                      className="rounded-lg p-2 hover:bg-[#f5f5f3] disabled:opacity-30"
                    >
                      <ArrowDown size={17} />
                    </button>

                    <Link
                      to={`/dashboard/admin/products/${product.id}`}
                      aria-label="Редактирай продукт"
                      className="rounded-lg p-2 hover:bg-[#f5f5f3]"
                    >
                      <Pencil size={17} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-xs text-[#999]">
        {collection.status === "ready" && `Показани продукти: ${filtered.length} от ${products.length}`}
      </p>
    </div>
  );
}
