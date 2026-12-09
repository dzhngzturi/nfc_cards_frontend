import { useInitialLoad } from "../hooks/useInitialLoad";
import AdminTableState from "../components/admin/AdminTableState";
import { AdminPaginationButton } from "../components/admin/AdminListControls";
// src/pages/admin/AdminAnalyticsPage.tsx
import React from "react";
import { formatDateTime } from "../utils/formatDate";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { getApiErrorMessage } from "../api/errors";
import { Link } from "react-router-dom";
import {
  fetchAdminAnalyticsOverview,
  fetchAdminAnalyticsCards,
  type AdminOverviewResponse,
  type AdminCardsResponse,
} from "../api/adminAnalytics";

import AnalyticsLineChart from "../components/charts/AnalyticsLineChart";

const Stat: React.FC<{ label: string; value: number | string }> = ({
  label,
  value,
}) => (
  <div
    className="
      rounded-2xl border border-[#e7e7e5] bg-white px-4 py-4 shadow-sm
      transition-all duration-200
      hover:bg-[#fafaf9] hover:border-[#d6d3d1] hover:-translate-y-0.5
    "
  >
    <div className="text-[11px] uppercase tracking-wide text-[#737373]">
      {label}
    </div>
    <div className="mt-1 text-xl font-semibold text-[#171717]">{value}</div>
  </div>
);

type SortKey = NonNullable<
  Parameters<typeof fetchAdminAnalyticsCards>[0]["sort"]
>;
type SortDir = NonNullable<
  Parameters<typeof fetchAdminAnalyticsCards>[0]["dir"]
>;

function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || "").toLowerCase();
  const isActive = s === "active";

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] border",
        isActive
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-[#e7e7e5] bg-[#f7f7f5] text-[#525252]",
      ].join(" ")}
      title={status || "—"}
    >
      <span
        className={[
          "h-1.5 w-1.5 rounded-full",
          isActive ? "bg-emerald-600" : "bg-neutral-400",
        ].join(" ")}
      />
      {status || "—"}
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
      className={[
        "inline-flex items-center gap-2 font-medium select-none",
        "hover:text-[#171717] transition",
        alignRight ? "ml-auto" : "",
        active ? "text-[#171717]" : "text-[#404040]",
      ].join(" ")}
      title="Sort"
    >
      {label}
      <span
        className={[
          "text-[10px] opacity-80 transition",
          active ? "opacity-100" : "opacity-40",
        ].join(" ")}
      >
        {active ? (dir === "desc" ? "▼" : "▲") : "⇅"}
      </span>
    </button>
  );
}

const AdminAnalyticsPage: React.FC = () => {
  const [days, setDays] = React.useState(30);

  const [q, setQ] = React.useState("");
  const qDebounced = useDebouncedValue(q, 450);

  const [page, setPage] = React.useState(1);

  const [sortKey, setSortKey] = React.useState<SortKey>("views");
  const [sortDir, setSortDir] = React.useState<SortDir>("desc");

  const [settledKey, setSettledKey] = React.useState<string | null>(null);
  const [revision, setRevision] = React.useState(0);
  const [error, setError] = React.useState("");
  const [overview, setOverview] = React.useState<AdminOverviewResponse | null>(
    null,
  );

  const [cardsData, setCardsData] = React.useState<AdminCardsResponse | null>(
    null,
  );

  const requestKey = JSON.stringify([days, qDebounced, page, sortKey, sortDir, revision]);
  const valid = true;
  const loading = valid && settledKey !== requestKey;
  const request = React.useCallback(async (signal: AbortSignal) => {
    if (!valid) return;
    try {
      const [o, c] = await Promise.all([
        fetchAdminAnalyticsOverview(days),
        fetchAdminAnalyticsCards({
          days,
          q: qDebounced.trim() || undefined,
          page,
          sort: sortKey,
          dir: sortDir,
        }),
      ]);
      if (signal.aborted) return;
      setError("");
      setOverview(o);
      setCardsData(c);
    } catch (err) {
      if (signal.aborted) return;
      console.error("Admin analytics load failed:", err);
      setError(
        getApiErrorMessage(
          err,
          "Неуспешно зареждане на статистиката. Опитай отново.",
        ),
      );
    } finally {
      if (!signal.aborted) setSettledKey(requestKey);
    }
  }, [days, qDebounced, page, sortKey, sortDir, requestKey, valid]);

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

  const series = (overview?.series?.views_by_day ?? [])
    .map((x) => ({
      date: String(x.d ?? ""),
      views: Number(x.c ?? 0),
    }))
    .filter((x) => x.date)
    .sort((a, b) => a.date.localeCompare(b.date));

  const current = cardsData?.pagination?.current_page ?? page;
  const last = cardsData?.pagination?.last_page ?? 1;

  const topViews = Number(overview?.totals?.views ?? 0);
  const topCalls = Number(overview?.totals?.click_call ?? 0);
  const topUnique = Number(overview?.totals?.unique_sessions ?? 0);
  const topShares = Number(overview?.totals?.click_share ?? 0);
  const topSaves = Number(overview?.totals?.click_save_contact ?? 0);
  const topLeads = Number(overview?.totals?.leads ?? 0);
  const topSocial = Number(overview?.totals?.social_clicks ?? 0); // ✅ NEW

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-4 py-7 text-[#171717]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Admin analytics</h1>
          <p className="text-sm text-[#737373] mt-1">
            Общ обзор за всички карти.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#737373]">Days</span>
            <select
              className="
                rounded-xl border border-[#d6d3d1] bg-white px-3 py-2 text-sm text-[#171717]
                transition-all duration-200
                hover:border-[#a3a3a3] hover:bg-[#fafaf9]
                focus:outline-none focus:ring-2 focus:ring-neutral-300
              "
              value={days}
              onChange={(e) => {
                setPage(1);
                setDays(Number(e.target.value));
              }}
            >
              <option value={7}>7</option>
              <option value={30}>30</option>
              <option value={90}>90</option>
              <option value={180}>180</option>
            </select>
          </div>
        </div>
      </div>

      {/* Top stats */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3">
        <Stat label="Views" value={overview ? topViews : "—"} />
        <Stat label="Calls" value={overview ? topCalls : "—"} />
        <Stat label="Unique sessions" value={overview ? topUnique : "—"} />
        <Stat label="Shares" value={overview ? topShares : "—"} />
        <Stat label="Saves" value={overview ? topSaves : "—"} />
        <Stat label="Social clicks" value={overview ? topSocial : "—"} />{" "}
        {/* ✅ NEW */}
        <Stat label="Leads" value={overview ? topLeads : "—"} />
      </div>

      {/* Chart */}
      <div
        className="
          mt-4 rounded-3xl border border-[#e7e7e5] bg-white p-4
          transition-all duration-200
          hover:bg-[#fafaf9] hover:border-[#d6d3d1]
        "
      >
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">Views per day</div>
          <div className="text-[11px] text-[#737373]">Last {days} days</div>
        </div>

        <AnalyticsLineChart
          title="Views per day"
          subtitleRight={`Last ${days} days`}
          data={series}
          xKey="date"
          yKey="views"
          height={256}
          emptyText="No views in the selected period."
        />
      </div>

      {/* Cards */}
      <div className="mt-8 rounded-3xl border border-[#e7e7e5] bg-white overflow-hidden">
        <div className="p-4 border-b border-[#e7e7e5] flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold">Cards</div>
            <div className="text-[11px] text-[#737373]">
              Търси по UID, label, owner email
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <input
              className="
                w-full sm:w-96 rounded-xl border border-[#d6d3d1] bg-white px-3 py-2 text-sm text-[#171717]
                placeholder:text-[#171717]0
                focus:outline-none focus:ring-2 focus:ring-neutral-300
              "
              placeholder="Search…"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
            />

            <button
              className="
                rounded-xl border border-[#d6d3d1] bg-white px-4 py-2 text-sm
                hover:bg-[#f5f5f4] transition disabled:opacity-50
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
          <table className="w-full min-w-[1050px] text-sm">
            <thead className="bg-[#fafaf9] text-[#404040]">
              <tr>
                <th className="text-left px-4 py-3 font-medium">UID</th>
                <th className="text-left px-4 py-3 font-medium">Label</th>
                <th className="text-left px-4 py-3 font-medium">Owner</th>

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
                    label="Last scanned"
                    active={sortKey === "last_scanned_at"}
                    dir={sortDir}
                    onClick={() => toggleSort("last_scanned_at")}
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">
                  <SortHeader
                    label="Views"
                    active={sortKey === "views"}
                    dir={sortDir}
                    onClick={() => toggleSort("views")}
                    alignRight
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">
                  <SortHeader
                    label="Calls"
                    active={sortKey === "calls"}
                    dir={sortDir}
                    onClick={() => toggleSort("calls")}
                    alignRight
                  />
                </th>

                {/* ✅ NEW */}
                <th className="text-right px-4 py-3 font-medium">
                  <SortHeader
                    label="Social"
                    active={sortKey === "social_clicks"}
                    dir={sortDir}
                    onClick={() => toggleSort("social_clicks")}
                    alignRight
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">
                  <SortHeader
                    label="Unique"
                    active={sortKey === "unique_sessions"}
                    dir={sortDir}
                    onClick={() => toggleSort("unique_sessions")}
                    alignRight
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">
                  <SortHeader
                    label="Leads"
                    active={sortKey === "leads"}
                    dir={sortDir}
                    onClick={() => toggleSort("leads")}
                    alignRight
                  />
                </th>

                <th className="text-right px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>

            <tbody>
              {(cardsData?.cards || []).map((c) => (
                <tr
                  key={c.uid}
                  className="border-t border-[#e7e7e5] hover:bg-[#fafaf9] transition"
                >
                  <td className="px-4 py-3 font-mono text-[12px] text-[#262626]">
                    {c.uid}
                  </td>
                  <td className="px-4 py-3 text-[#171717]">{c.label || "—"}</td>
                  <td className="px-4 py-3 text-[#404040]">
                    {c.owner?.email || "—"}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>

                  <td className="px-4 py-3 text-[#404040] text-[12px]">
                    {formatDateTime(c.last_scanned_at)}
                  </td>

                  <td className="px-4 py-3 text-right text-[#171717]">
                    {Number(c.stats?.views ?? 0)}
                  </td>

                  <td className="px-4 py-3 text-right text-[#171717]">
                    {Number(c.stats?.calls ?? 0)}
                  </td>

                  {/* ✅ NEW */}
                  <td className="px-4 py-3 text-right text-[#171717]">
                    {Number(c.stats?.social_clicks ?? 0)}
                  </td>

                  <td className="px-4 py-3 text-right text-[#171717]">
                    {Number(c.stats?.unique_sessions ?? 0)}
                  </td>

                  <td className="px-4 py-3 text-right text-[#171717]">
                    {Number(c.stats?.leads ?? 0)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/dashboard/admin/analytics/cards/${c.uid}`}
                      className="
                        inline-flex items-center justify-center rounded-xl
                        border border-[#d6d3d1] bg-white px-3 py-1.5 text-xs
                        hover:bg-[#f5f5f4] hover:border-[#a3a3a3] transition
                      "
                    >
                      Details
                    </Link>
                  </td>
                </tr>
              ))}

              {!loading &&
                (!cardsData?.cards || cardsData.cards.length === 0) && (
                  <AdminTableState colSpan={11} className="px-4 py-8 text-[#737373]">
                      No cards found.
                    </AdminTableState>
                )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-[#e7e7e5] flex items-center justify-between text-xs text-[#404040]">
          <div>
            Page <span className="text-[#171717]">{current}</span> /{" "}
            <span className="text-[#171717]">{last}</span>
          </div>

          <div className="flex gap-2">
            <AdminPaginationButton direction="previous" page={current} lastPage={last} setPage={setPage} busy={loading} className="
                rounded-xl border border-[#d6d3d1] bg-white px-3 py-1.5
                hover:bg-[#f5f5f4] transition disabled:opacity-50
              ">
              Prev
            </AdminPaginationButton>

            <AdminPaginationButton direction="next" page={current} lastPage={last} setPage={setPage} busy={loading} className="
                rounded-xl border border-[#d6d3d1] bg-white px-3 py-1.5
                hover:bg-[#f5f5f4] transition disabled:opacity-50
              ">
              Next
            </AdminPaginationButton>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}
      {loading && <div className="mt-4 text-sm text-[#737373]">Зареждане…</div>}
    </div>
  );
};

export default AdminAnalyticsPage;
