// src/components/charts/AnalyticsDonut.tsx
import React from "react";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import ChartContainer, { type ChartSize } from "./ChartContainer";

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

type DonutTooltipProps = {
  active?: boolean;
  payload?: Array<{
    payload?: DonutRow;
  }>;
};

export type DonutRow<K extends string = string> = {
  key: K;
  name: string;
  value: number;
  color: string;
};

type Props<K extends string = string> = {
  title: string;
  subtitle?: string;
  subtitleRight?: string;
  rows: DonutRow<K>[];
  /** px */
  height?: number;
  emptyText?: string;
  totalLabel?: string;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("bg-BG").format(value);

export default function AnalyticsDonut<K extends string = string>({
  title,
  subtitle,
  subtitleRight,
  rows,
  height = 288,
  emptyText = "Няма данни",
  totalLabel = "ОБЩО",
}: Props<K>) {
  const [activeKey, setActiveKey] = React.useState<string | null>(null);
  const validRows = rows.filter(
    (row) => Number.isFinite(row.value) && row.value > 0,
  );
  const total = validRows.reduce((sum, row) => sum + row.value, 0);
  const activeRow = validRows.find((row) => row.key === activeKey) ?? null;

  const pct = (value: number) =>
    total > 0 ? `${Math.round((value / total) * 100)}%` : "0%";

  const CustomTooltip = ({ active, payload }: DonutTooltipProps) => {
    if (!active || !payload?.length) return null;

    const row = payload[0]?.payload;

    if (!row) return null;
    return (
      <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 shadow-xl">
        <div className="flex items-center gap-2 font-medium">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: row.color }}
          />
          {row.name}
        </div>
        <div className="mt-1 text-neutral-600">
          <strong className="text-neutral-900">
            {formatNumber(row.value)}
          </strong>{" "}
          · {pct(row.value)}
        </div>
      </div>
    );
  };

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-950 sm:text-base">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>
          )}
        </div>
        {subtitleRight && (
          <span className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-600">
            {subtitleRight}
          </span>
        )}
      </div>

      {total === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-10 text-center text-sm text-neutral-500">
          {emptyText}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <ChartContainer height={height} className="w-full min-w-0">
            {({ w, h }: ChartSize) => (
              <PieChart width={w} height={h}>
                <Pie
                  data={validRows}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={Math.min(w, h) * 0.28}
                  outerRadius={Math.min(w, h) * 0.4}
                  paddingAngle={2}
                  onMouseEnter={(_, index) =>
                    setActiveKey(validRows[index]?.key ?? null)
                  }
                  onMouseLeave={() => setActiveKey(null)}
                >
                  {validRows.map((row) => (
                    <Cell
                      key={row.key}
                      fill={row.color}
                      opacity={!activeKey || activeKey === row.key ? 1 : 0.3}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <text
                  x="50%"
                  y="45%"
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{
                    fill: "#737373",
                    fontSize: 10,
                    fontWeight: 600,
                    letterSpacing: 0.5,
                  }}
                >
                  {(activeRow ? activeRow.name : totalLabel).toUpperCase()}
                </text>
                <text
                  x="50%"
                  y="56%"
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ fill: "#171717", fontSize: 27, fontWeight: 750 }}
                >
                  {formatNumber(activeRow ? activeRow.value : total)}
                </text>
                <text
                  x="50%"
                  y="67%"
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ fill: "#737373", fontSize: 11 }}
                >
                  {activeRow ? pct(activeRow.value) : "събития"}
                </text>
              </PieChart>
            )}
          </ChartContainer>

          <div className="min-w-0">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Легенда
            </h4>
            <div className="space-y-2">
              {validRows.map((row) => {
                const isActive = activeKey === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onMouseEnter={() => setActiveKey(row.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onFocus={() => setActiveKey(row.key)}
                    onBlur={() => setActiveKey(null)}
                    className={cn(
                      "w-full rounded-xl border px-3 py-2.5 text-left transition-colors",
                      "border-neutral-200 bg-neutral-50 hover:border-neutral-400 hover:bg-neutral-100",
                      isActive && "border-neutral-900 bg-neutral-100",
                    )}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="truncate text-sm font-medium text-neutral-800">
                          {row.name}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-baseline gap-2">
                        <strong className="text-sm text-neutral-950">
                          {formatNumber(row.value)}
                        </strong>
                        <span className="text-xs text-neutral-500">
                          {pct(row.value)}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-neutral-500">
              Посочи сегмент или ред от легендата, за да видиш подробности.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
