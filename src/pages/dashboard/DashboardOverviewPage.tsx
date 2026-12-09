// src/pages/dashboard/DashboardOverviewPage.tsx
import React from "react";
import { fetchDashboardOverview } from "../../api/dashboard";
import MySubscriptionCard from "../../components/admin/MySubscriptionCard";
import AnalyticsDonut, {
  type DonutRow,
} from "../../components/charts/AnalyticsDonut";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Eye,
  MousePointerClick,
  Phone,
  Share2,
  Users,
  UserPlus,
  Download,
  RefreshCw,
  CreditCard,
} from "lucide-react";

type Stats = Record<string, unknown>;
type CardInfo = {
  uid: string;
  label?: string | null;
  stats_30d?: Stats;
  stats?: Stats;
};
type Overview = { cards?: CardInfo[] };
type DonutKey =
  | "views"
  | "calls"
  | "saves"
  | "shares"
  | "social_clicks"
  | "leads";
const META: Record<DonutKey, { name: string; color: string }> = {
  views: { name: "Преглеждания", color: "#38bdf8" },
  calls: { name: "Обаждания", color: "#34d399" },
  saves: { name: "Запазени контакти", color: "#fbbf24" },
  shares: { name: "Споделяния", color: "#a78bfa" },
  social_clicks: { name: "Социални мрежи", color: "#f97316" },
  leads: { name: "Получени контакти", color: "#fb7185" },
};
const fmt = (value: number) => new Intl.NumberFormat("bg-BG").format(value);
const num = (value: unknown) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};
const periodName = (days: number) =>
  days === 0 ? "Днес" : `Последните ${days} дни`;

const DashboardOverviewPage: React.FC = () => {
  const [days, setDays] = React.useState(0);
  const [selectedUid, setSelectedUid] = React.useState<string | null>(null);
  const [data, setData] = React.useState<Overview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const refresh = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((v) => v + 1);
  };

  React.useEffect(() => {
    let alive = true;
    fetchDashboardOverview(days)
      .then((result: Overview) => {
        if (!alive) return;
        setData(result);
        const cards = result?.cards ?? [];
        setSelectedUid((prev) =>
          prev && cards.some((c) => c.uid === prev)
            ? prev
            : (cards[0]?.uid ?? null),
        );
      })
      .catch(() => {
        if (alive)
          setError("Не успяхме да заредим статистиките. Опитай отново.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [days, refreshKey]);

  const cards = data?.cards ?? [];
  const selected = cards.find((c) => c.uid === selectedUid) ?? cards[0];
  // Preserve the existing API fallback logic.
  const s = (selected?.stats_30d ?? selected?.stats ?? {}) as Stats;
  const views = num(s.views);
  const calls = num(s.calls ?? s.click_call);
  const saves = num(s.saves ?? s.click_save_contact);
  const shares = num(s.shares ?? s.click_share);
  const socialClicks = num(s.social_clicks);
  const leads = num(s.leads);
  const unique = num(s.unique_sessions);
  const engagement = calls + saves + shares + socialClicks + leads;
  const stats = [
    {
      label: "Преглеждания",
      value: views,
      icon: Eye,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
    {
      label: "Социални кликове",
      value: socialClicks,
      icon: MousePointerClick,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
    {
      label: "Обаждания",
      value: calls,
      icon: Phone,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
    {
      label: "Запазени контакти",
      value: saves,
      icon: Download,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
    {
      label: "Споделяния",
      value: shares,
      icon: Share2,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
    {
      label: "Получени контакти",
      value: leads,
      icon: UserPlus,
      color: "text-zinc-800",
      bg: "bg-zinc-100",
    },
  ];
  const values: Record<DonutKey, number> = {
    views,
    calls,
    saves,
    shares,
    social_clicks: socialClicks,
    leads,
  };
  const donutRows: Array<DonutRow<DonutKey>> = (Object.keys(META) as DonutKey[])
    .map((key) => ({
      key,
      name: META[key].name,
      color: META[key].color,
      value: values[key],
    }))
    .filter((row) => row.value > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 text-zinc-900 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-wide text-zinc-700">
            <Activity size={13} /> NFC CARDS · АНАЛИЗИ
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Твоето табло
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Следи представянето на дигиталните си визитки на едно място.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 sm:flex-none">
            <CalendarDays size={16} className="shrink-0 text-zinc-800" />
            <select
              aria-label="Период"
              className="w-full cursor-pointer bg-transparent font-medium text-zinc-950 outline-none"
              value={days}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (next === days) return;
                setLoading(true);
                setError(null);
                setDays(next);
              }}
            >
              <option className="bg-white text-zinc-900" value={0}>
                Днес
              </option>
              <option className="bg-white text-zinc-900" value={7}>
                7 дни
              </option>
              <option className="bg-white text-zinc-900" value={30}>
                30 дни
              </option>
              <option className="bg-white text-zinc-900" value={90}>
                90 дни
              </option>
            </select>
          </label>
          <button
            type="button"
            aria-label="Обнови статистиките"
            title="Обнови"
            onClick={refresh}
            disabled={loading}
            className="rounded-xl border border-zinc-200 bg-white p-3 text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <MySubscriptionCard />

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={refresh}
          >
            Опитай отново
          </button>
        </div>
      )}
      {loading && (
        <div
          role="status"
          className="mt-8 rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600"
        >
          Зареждане на статистиките…
        </div>
      )}
      {!loading && !error && cards.length === 0 && (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center">
          <CreditCard className="mx-auto mb-3 text-zinc-500" size={32} />
          <h2 className="font-semibold">Все още няма визитки</h2>
          <p className="mt-2 text-sm text-zinc-600">
            След като имаш активна визитка, статистиките ще се появят тук.
          </p>
        </div>
      )}

      {!loading && !error && selected && (
        <>
          <section className="mt-8" aria-label="Избор на визитка">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-800">
                Моите визитки
              </h2>
              <span className="text-xs text-zinc-500">
                {fmt(cards.length)} общо
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => {
                const active = card.uid === selected.uid;
                return (
                  <button
                    type="button"
                    key={card.uid}
                    aria-pressed={active}
                    onClick={() => setSelectedUid(card.uid)}
                    className={`group flex min-w-0 items-center gap-3 rounded-2xl border p-4 text-left transition ${active ? "border-zinc-900 bg-zinc-100 shadow-sm" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${active ? "bg-zinc-200 text-zinc-700" : "bg-zinc-100 text-zinc-600"}`}
                    >
                      <CreditCard size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-zinc-950">
                        {card.label || "Визитка"}
                      </span>
                      <span className="mt-1 block truncate font-mono text-[11px] text-zinc-600">
                        {card.uid}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={17}
                      className={active ? "text-zinc-800" : "text-zinc-500"}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-7 rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-zinc-800">
                  ИЗБРАНА ВИЗИТКА
                </div>
                <h2 className="mt-1 text-xl font-bold text-zinc-950">
                  {selected.label || "Визитка"}
                </h2>
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  {selected.uid}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
                <Users size={20} className="text-zinc-800" />
                <div>
                  <div className="text-[11px] text-zinc-600">
                    Уникални сесии
                  </div>
                  <div className="text-lg font-bold text-zinc-950">
                    {fmt(unique)}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {stats.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 transition hover:border-zinc-200"
                  >
                    <div
                      className={`mb-4 inline-flex rounded-xl p-2.5 ${item.bg} ${item.color}`}
                    >
                      <Icon size={19} />
                    </div>
                    <div className="text-2xl font-bold tracking-tight text-zinc-950">
                      {fmt(item.value)}
                    </div>
                    <div className="mt-1 text-xs leading-5 text-zinc-600">
                      {item.label}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-zinc-700">
                <Activity size={17} className="text-zinc-800" /> Общо
                взаимодействия{" "}
                <span className="text-xs text-zinc-500">
                  (без преглеждания)
                </span>
              </div>
              <strong className="text-xl text-zinc-950">
                {fmt(engagement)}
              </strong>
            </div>
            <div className="mt-6">
              <AnalyticsDonut
                title="Разпределение на активността"
                subtitleRight={periodName(days)}
                rows={donutRows}
                emptyText="Все още няма данни за избрания период."
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default DashboardOverviewPage;
