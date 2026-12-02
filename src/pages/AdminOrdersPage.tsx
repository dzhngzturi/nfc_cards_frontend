import { AdminPaginationButton } from "../components/admin/AdminListControls";
import { formatPrice } from "../utils/formatPrice";
import { formatOrderDate as formatDate } from "../utils/formatDate";
import { usePaginatedSearch } from "../hooks/usePaginatedSearch";
import { getApiErrorMessage } from "../api/errors";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Loader2, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdminOrders,
  ORDER_STATUS_LABELS,
  type AdminOrder,
  type LaravelPage,
  type OrderStatus,
} from "../api/adminOrders";

const statuses = Object.entries(ORDER_STATUS_LABELS) as [OrderStatus, string][];

export default function AdminOrdersPage() {
  const { search, setSearch, query, page, setPage } = usePaginatedSearch();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState<LaravelPage<AdminOrder> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestKey = JSON.stringify([query, status, page, refreshKey]);

  const [previousRequestKey, setPreviousRequestKey] = useState(requestKey);

  if (previousRequestKey !== requestKey) {
    setPreviousRequestKey(requestKey);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    let active = true;

    void getAdminOrders({ q: query, status, page, per_page: 20 })
      .then((orders) => {
        if (active) setResult(orders);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = getApiErrorMessage(
          err,
          "Неуспешно зареждане на поръчките.",
        );
        setError(message);
        setResult(null);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, status, page, refreshKey]);

  const orders = result?.data ?? [];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[#888]">
            <ClipboardList size={15} /> Продажби
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Поръчки
          </h1>
          <p className="mt-2 text-sm text-[#777]">
            Преглед и управление на клиентските поръчки.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#ddd] bg-white px-4 py-3 text-sm font-semibold hover:bg-[#f4f4f2] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
          Обнови
        </button>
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
            placeholder="Номер, име, имейл или телефон..."
            aria-label="Търси поръчки"
            className="w-full rounded-xl border border-[#ddd] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#111]"
          />
        </div>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | "");
            setPage(1);
          }}
          aria-label="Филтър по статус"
          className="min-w-[190px] rounded-xl border border-[#ddd] bg-white px-4 py-3 text-sm outline-none focus:border-[#111]"
        >
          <option value="">Всички статуси</option>
          {statuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9e9e6] bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-[#777]">
            <Loader2 size={18} className="animate-spin" /> Зареждане...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-red-700" role="alert">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <ClipboardList size={34} className="text-[#aaa]" />
            <h2 className="mt-4 font-semibold">Няма намерени поръчки</h2>
            <p className="mt-2 text-sm text-[#777]">
              Промени търсенето или избрания статус.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#f8f8f6] text-xs text-[#777]">
                <tr>
                  <th className="px-5 py-4 font-semibold">Поръчка</th>
                  <th className="px-5 py-4 font-semibold">Клиент</th>
                  <th className="px-5 py-4 font-semibold">Дата</th>
                  <th className="px-5 py-4 font-semibold">Продукти</th>
                  <th className="px-5 py-4 font-semibold">Сума</th>
                  <th className="px-5 py-4 font-semibold">Статус</th>
                  <th className="px-5 py-4 font-semibold">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efefed]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fafaf9]">
                    <td className="px-5 py-4 font-bold">#{order.id}</td>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{order.customer_name}</div>
                      <div className="mt-1 text-xs text-[#777]">
                        {order.customer_email}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-[#666]">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-5 py-4">{order.items_count ?? "—"}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {formatPrice(order.total_cents)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-[#f1f1ef] px-3 py-1.5 text-xs font-semibold">
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        to={`/dashboard/admin/orders/${order.id}`}
                        className="inline-flex rounded-lg border border-[#ddd] px-3 py-2 text-xs font-semibold hover:bg-[#f4f4f2]"
                      >
                        Преглед
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {result && !error && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#777]">
          <span>
            Показани {result.from ?? 0}–{result.to ?? 0} от {result.total}{" "}
            поръчки
          </span>
          <div className="flex items-center gap-3">
            <AdminPaginationButton
              direction="previous"
              page={page}
              lastPage={result.last_page}
              setPage={setPage}
              busy={loading}
              className="rounded-lg border border-[#ddd] bg-white px-3 py-2 disabled:opacity-40"
            >
              Назад
            </AdminPaginationButton>
            <span>
              {result.current_page} / {result.last_page}
            </span>
            <AdminPaginationButton
              direction="next"
              page={page}
              lastPage={result.last_page}
              setPage={setPage}
              busy={loading}
              className="rounded-lg border border-[#ddd] bg-white px-3 py-2 disabled:opacity-40"
            >
              Напред
            </AdminPaginationButton>
          </div>
        </div>
      )}
    </div>
  );
}
