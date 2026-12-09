import { useInitialLoad } from "../hooks/useInitialLoad";
import AdminTableState from "../components/admin/AdminTableState";
import { AdminPaginationButton } from "../components/admin/AdminListControls";
// src/pages/admin/AdminInquiriesPage.tsx
import React from "react";
import { formatDateTime } from "../utils/formatDate";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { getApiErrorMessage } from "../api/errors";
import { Link } from "react-router-dom";
import {
  fetchAdminInquiries,
  type InquiryStatus,
  type AdminInquiry,
  type AdminInquiriesResponse,
} from "../api/adminInquiries";

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

type SortKey = NonNullable<Parameters<typeof fetchAdminInquiries>[0]["sort"]>;
type SortDir = NonNullable<Parameters<typeof fetchAdminInquiries>[0]["dir"]>;

function StatusBadge({ status }: { status: InquiryStatus }) {
  const map: Record<InquiryStatus, string> = {
    new: "border-zinc-300 bg-zinc-100 text-zinc-800",
    contacted: "border-amber-200 bg-amber-50 text-amber-800",
    closed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] border",
        map[status],
      )}
      title={status}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  alignRight,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  alignRight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 font-medium select-none",
        "hover:text-zinc-950 transition",
        alignRight ? "ml-auto" : "",
        active ? "text-zinc-900" : "text-zinc-600",
      )}
      title="Сортирай"
    >
      {label}
      <span
        className={cn(
          "text-[10px] opacity-80 transition",
          active ? "opacity-100" : "opacity-40",
        )}
      >
        {active ? (dir === "desc" ? "▼" : "▲") : "⇅"}
      </span>
    </button>
  );
}

const DAYS_OPTIONS: Array<{ label: string; value: number }> = [
  { label: "Днес", value: 1 },
  { label: "7", value: 7 },
  { label: "30", value: 30 },
  { label: "90", value: 90 },
];

const AdminInquiriesPage: React.FC = () => {
  const [days, setDays] = React.useState<number>(1); // ✅ Today first
  const [status, setStatus] = React.useState<"all" | InquiryStatus>("all");

  const [q, setQ] = React.useState("");
  const qDebounced = useDebouncedValue(q, 450);

  const [page, setPage] = React.useState(1);
  const [sortKey, setSortKey] = React.useState<SortKey>("created_at");
  const [sortDir, setSortDir] = React.useState<SortDir>("desc");

  const [settledKey, setSettledKey] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [data, setData] = React.useState<AdminInquiriesResponse | null>(null);
  const [error, setError] = React.useState("");

  const requestKey = JSON.stringify([days, status, qDebounced, page, sortKey, sortDir, revision]);
  const valid = true;
  const loading = valid && settledKey !== requestKey;
  const request = React.useCallback(async (signal: AbortSignal) => {
    if (!valid) return;
    try {
      const d = await fetchAdminInquiries({
        days,
        status,
        q: qDebounced.trim() || undefined,
        page,
        sort: sortKey,
        dir: sortDir,
      });
      if (signal.aborted) return;
      setError("");
      setData(d);
    } catch (err) {
      if (signal.aborted) return;
      console.error(err);
      setError(
        getApiErrorMessage(
          err,
          "Неуспешно зареждане на запитванията. Опитай отново.",
        ),
      );
    } finally {
      if (!signal.aborted) setSettledKey(requestKey);
    }
  }, [days, status, qDebounced, page, sortKey, sortDir, requestKey, valid]);

  useInitialLoad(request);

  const load = () => setRevision((value) => value + 1);

  const toggleSort = (key: SortKey) => {
    setPage(1);
    if (key === sortKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const current = data?.pagination?.current_page ?? page;
  const last = data?.pagination?.last_page ?? 1;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 text-zinc-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Запитвания</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Запитвания от сайта (форма).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">Период</span>
          <select
            className="
              rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900
              transition-all duration-200
              hover:border-zinc-300 hover:bg-zinc-50
              focus:outline-none focus:ring-2 focus:ring-zinc-300
            "
            value={days}
            onChange={(e) => {
              setPage(1);
              setDays(Number(e.target.value));
            }}
          >
            {DAYS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <span className="text-xs text-zinc-500 ml-2">Статус</span>
          <select
            className="
              rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900
              transition-all duration-200
              hover:border-zinc-300 hover:bg-zinc-50
              focus:outline-none focus:ring-2 focus:ring-zinc-300
            "
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as "all" | InquiryStatus);
            }}
          >
            <option value="all">All</option>
            <option value="new">new</option>
            <option value="contacted">contacted</option>
            <option value="closed">closed</option>
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Table */}
      <div className="mt-6 rounded-3xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold">Всички запитвания</div>
            <div className="text-[11px] text-zinc-500">
              Search: name / email / phone / message
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <input
              className="
                w-full sm:w-96 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900
                placeholder:text-zinc-400
                focus:outline-none focus:ring-2 focus:ring-zinc-300
              "
              placeholder="Търси по име, имейл, телефон…"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
            />
            <button
              className="
                rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm
                hover:bg-zinc-100 transition disabled:opacity-50
              "
              onClick={() => load()}
              disabled={loading}
              title="Force search now"
            >
              Search
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Name</th>

                <th className="text-left px-4 py-3 font-medium">
                  <SortHeader
                    label="Email"
                    active={sortKey === "email"}
                    dir={sortDir}
                    onClick={() => toggleSort("email")}
                  />
                </th>

                <th className="text-left px-4 py-3 font-medium">Phone</th>
                <th className="text-left px-4 py-3 font-medium">Business</th>

                <th className="text-left px-4 py-3 font-medium">
                  <SortHeader
                    label="Status"
                    active={sortKey === "status"}
                    dir={sortDir}
                    onClick={() => toggleSort("status")}
                  />
                </th>

                <th className="text-left px-4 py-3 font-medium">
                  <SortHeader
                    label="Created"
                    active={sortKey === "created_at"}
                    dir={sortDir}
                    onClick={() => toggleSort("created_at")}
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>

            <tbody>
              {(data?.inquiries || []).map((i: AdminInquiry) => (
                <tr
                  key={i.id}
                  className="border-t border-zinc-100 hover:bg-zinc-50 transition"
                >
                  <td className="px-4 py-3 text-zinc-900">
                    <div className="font-medium">{i.full_name}</div>
                    <div className="text-[11px] text-zinc-500 line-clamp-1 max-w-[520px]">
                      {i.message}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-zinc-600">{i.email}</td>
                  <td className="px-4 py-3 text-zinc-600">{i.phone}</td>
                  <td className="px-4 py-3 text-zinc-600">
                    {i.business_type || "—"}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={i.status} />
                  </td>

                  <td className="px-4 py-3 text-zinc-600 text-[12px]">
                    {formatDateTime(i.created_at)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/dashboard/admin/inquiries/${i.id}`}
                      className="
                        inline-flex items-center justify-center rounded-xl
                        border border-zinc-300 bg-white px-3 py-1.5 text-xs
                        hover:bg-zinc-100 hover:border-zinc-300 transition
                      "
                    >
                      Details
                    </Link>
                  </td>
                </tr>
              ))}

              {!loading &&
                (!data?.inquiries || data.inquiries.length === 0) && (
                  <AdminTableState colSpan={7} className="px-4 py-8 text-zinc-500">
                      Няма намерени запитвания.
                    </AdminTableState>
                )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-600">
          <div>
            Page <span className="text-zinc-900">{current}</span> /{" "}
            <span className="text-zinc-900">{last}</span>
          </div>

          <div className="flex gap-2">
            <AdminPaginationButton direction="previous" page={current} lastPage={last} setPage={setPage} busy={loading} className="
                rounded-xl border border-zinc-300 bg-white px-3 py-1.5
                hover:bg-zinc-100 transition disabled:opacity-50
              ">
              Prev
            </AdminPaginationButton>

            <AdminPaginationButton direction="next" page={current} lastPage={last} setPage={setPage} busy={loading} className="
                rounded-xl border border-zinc-300 bg-white px-3 py-1.5
                hover:bg-zinc-100 transition disabled:opacity-50
              ">
              Next
            </AdminPaginationButton>
          </div>
        </div>
      </div>

      {loading && <div className="mt-4 text-sm text-zinc-500">Зареждане…</div>}
    </div>
  );
};

export default AdminInquiriesPage;
