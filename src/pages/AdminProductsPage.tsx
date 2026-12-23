import { resolveAssetUrl } from "@/utils/assetUrl";
import { useInitialLoad } from "../hooks/useInitialLoad";
import { formatPrice } from "../utils/formatPrice";
import { getApiValidationErrorMessage } from "../api/errors";
import { useCallback, useMemo, useState } from "react";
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
  saveAdminProduct,
  deactivateAdminProduct,
  type ProductCategoryOption,
  type AdminProduct,
} from "../api/adminCatalog";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<ProductCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const request = useCallback((signal?: AbortSignal) => {
    return Promise.all([getAdminProducts(), getProductCategoryOptions()])
      .then((data) => {
        if (signal?.aborted) return;
        setProducts(data[0]);
        setCategories(data[1]);
      })
      .catch((err: unknown) => {
        if (signal?.aborted) return;
        toast.error(
          getApiValidationErrorMessage(err, "Възникна грешка. Опитай отново."),
        );
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useInitialLoad(request);
  const load = useCallback(() => {
    return request();
  }, [request]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLocaleLowerCase().includes(query) ||
        product.slug.toLocaleLowerCase().includes(query);

      const matchesCategory =
        !categoryId || String(product.category_id ?? "") === categoryId;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryId]);

  async function toggleProduct(product: AdminProduct) {
    setBusyId(product.id);

    try {
      if (product.is_active) {
        await deactivateAdminProduct(product.id);
      } else {
        await saveAdminProduct(
          {
            name: product.name,
            price_cents: product.price_cents,
            type: product.type,
            is_active: true,
          },
          product.id,
        );
      }

      toast.success("Статусът е обновен.");
      await load();
    } catch (error) {
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function moveProduct(index: number, direction: -1 | 1) {
    if (reordering || search || categoryId) return;

    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= products.length) return;

    const previous = [...products];
    const updated = [...products];

    [updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];

    setProducts(updated);
    setReordering(true);

    try {
      await reorderAdminProducts(updated.map((item) => item.id));
      await load();
      toast.success("Подредбата е запазена.");
    } catch (error) {
      setProducts(previous);
      toast.error(
        getApiValidationErrorMessage(error, "Възникна грешка. Опитай отново."),
      );
    } finally {
      setReordering(false);
    }
  }

  const canReorder = !search.trim() && !categoryId;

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
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-[#777]">
            <Loader2 size={18} className="animate-spin" />
            Зареждане...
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
              const firstImage = product.variants.find(
                (variant) => variant.images?.front,
              )?.images?.front;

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
                    disabled={busyId === product.id}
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
                      disabled={!canReorder || reordering || index === 0}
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
                        reordering ||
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
        Показани продукти: {filtered.length} от {products.length}
      </p>
    </div>
  );
}
