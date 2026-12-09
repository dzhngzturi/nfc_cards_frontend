import { useInitialLoad } from "../hooks/useInitialLoad";
// src/pages/admin/AdminAnalyticsCardPage.tsx
import React from "react";
import { getApiErrorMessage } from "../api/errors";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Eye,
  Users,
  Phone,
  Bookmark,
  Share2,
  MousePointerClick,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import {
  fetchAdminAnalyticsCardStats,
  type AdminCardStatsResponse,
} from "../api/adminAnalytics";
import AnalyticsLineChart from "../components/charts/AnalyticsLineChart";

const metrics = [
  { label: "Преглеждания", key: "views", icon: Eye },
  { label: "Уникални посещения", key: "unique_sessions", icon: Users },
  { label: "Обаждания", key: "click_call", icon: Phone },
  { label: "Запазени контакти", key: "click_save_contact", icon: Bookmark },
  { label: "Споделяния", key: "click_share", icon: Share2 },
  { label: "Социални мрежи", key: "social_clicks", icon: MousePointerClick },
  { label: "Получени контакти", key: "leads", icon: UserPlus },
] as const;

function addDay(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

const AdminAnalyticsCardPage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>();
  const [days, setDays] = React.useState(30);
  const [data, setData] = React.useState<AdminCardStatsResponse | null>(null);
  const [requestError, setRequestError] = React.useState("");
  const [refresh, setRefresh] = React.useState(0);
  const requestKey = JSON.stringify([uid, days, refresh]);
  const [settledKey, setSettledKey] = React.useState("");
  const loading = Boolean(uid) && settledKey !== requestKey;
  const error = !uid ? "Липсва UID на визитката." : loading ? "" : requestError;

  const request = React.useCallback(async (signal: AbortSignal) => {
    if (!uid) return;
    try {
      const result = await fetchAdminAnalyticsCardStats(uid, days);
      if (!signal.aborted) {
        setData(result);
        setRequestError("");
      }
    } catch (err) {
      if (!signal.aborted) {
        setRequestError(getApiErrorMessage(err, "Не успяхме да заредим статистиката. Опитай отново."));
        setData(null);
      }
    } finally {
      if (!signal.aborted) setSettledKey(requestKey);
    }
  }, [uid, days, requestKey]);
  useInitialLoad(request);

  const baseSeries = (data?.series?.views_by_day ?? [])
    .map((x) => ({ date: String(x.d ?? ""), views: Number(x.c ?? 0) }))
    .filter((x) => x.date)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Recharts needs at least two points to draw a line.
  const series =
    baseSeries.length === 1
      ? [
          baseSeries[0],
          { date: addDay(baseSeries[0].date), views: baseSeries[0].views },
        ]
      : baseSeries;
  const totals = data?.totals;
  const numberFormat = new Intl.NumberFormat("bg-BG");

  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#F8F8F7] px-4 py-8 text-[#111111] sm:px-6 lg:py-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              to="/dashboard/admin/analytics"
              className="mb-5 inline-flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-sm font-medium text-[#444] transition hover:border-[#BBB] hover:text-black"
            >
              <ArrowLeft size={16} /> Назад към статистиката
            </Link>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#777]">
              <BarChart3 size={15} /> NFC Cards / Analytics
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Статистика на визитка
            </h1>
            <p className="mt-2 break-all font-mono text-sm text-[#777]">
              UID: {uid ?? "—"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="analytics-period"
              className="text-sm font-medium text-[#555]"
            >
              Период
            </label>
            <select
              id="analytics-period"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-xl border border-[#DEDEDE] bg-white px-4 py-2.5 text-sm font-medium text-[#111] outline-none focus:border-[#111]"
            >
              <option value={7}>7 дни</option>
              <option value={30}>30 дни</option>
              <option value={90}>90 дни</option>
              <option value={180}>180 дни</option>
            </select>
            <button
              type="button"
              onClick={() => setRefresh((n) => n + 1)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DEDEDE] bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-[#F1F1F1] disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
              Обнови
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            role="status"
            className="rounded-2xl border border-[#E7E7E5] bg-white p-12 text-center text-sm text-[#666]"
          >
            Зареждане на статистиката…
          </div>
        ) : uid && data ? (
          <>
            <section
              className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
              aria-label="Основни показатели"
            >
              {metrics.map(({ label, key, icon: Icon }) => (
                <article
                  key={key}
                  className="rounded-2xl border border-[#E7E7E5] bg-white p-5 transition hover:border-[#CCC] hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-[#6B7280]">
                      {label}
                    </span>
                    <span className="rounded-xl bg-[#F5F5F4] p-2 text-[#333]">
                      <Icon size={17} />
                    </span>
                  </div>
                  <div className="mt-4 text-3xl font-semibold tracking-tight tabular-nums text-[#111]">
                    {numberFormat.format(Number(totals?.[key] ?? 0))}
                  </div>
                </article>
              ))}
            </section>
            <section className="rounded-3xl border border-[#E7E7E5] bg-white p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Преглеждания по дни</h2>
                  <p className="mt-1 text-xs text-[#777]">
                    Активност за избрания период
                  </p>
                </div>
                <span className="rounded-full bg-[#F5F5F4] px-3 py-1.5 text-xs font-medium text-[#555]">
                  Последни {days} дни
                </span>
              </div>
              <AnalyticsLineChart
                title="Преглеждания по дни"
                subtitleRight={`Последни ${days} дни`}
                data={series}
                xKey="date"
                yKey="views"
                height={320}
                emptyText="Няма преглеждания за избрания период."
                className="border-0 bg-white p-0"
              />
            </section>
          </>
        ) : !error ? (
          <div className="rounded-2xl border border-[#E7E7E5] bg-white p-10 text-center text-sm text-[#777]">
            Няма налични данни.
          </div>
        ) : null}
      </div>
    </main>
  );
};

export default AdminAnalyticsCardPage;
