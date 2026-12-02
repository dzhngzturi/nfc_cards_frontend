// src/components/charts/AnalyticsLineChart.tsx
import React from "react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as ReTooltip,
} from "recharts";
import ChartContainer, { type ChartSize } from "./ChartContainer";

type TooltipProps = React.ComponentProps<typeof ReTooltip>;

export type LinePoint = Record<string, unknown>;

type Props<T extends LinePoint> = {
  title: string;
  subtitleRight?: string;
  data: T[];
  xKey: keyof T & string;
  yKey: keyof T & string;
  height?: number;
  className?: string;
  emptyText?: string;
  lineStroke?: string;
  strokeWidth?: number;
  showDots?: boolean;
  xTickFontSize?: number;
  yTickFontSize?: number;
  tooltipLabelFormatter?: TooltipProps["labelFormatter"];
  tooltipValueFormatter?: TooltipProps["formatter"];
  /** Ако ChartContainer върне w=0, ползваме тази ширина. */
  fallbackWidth?: number;
};

export default function AnalyticsLineChart<T extends LinePoint>({
  title,
  subtitleRight,
  data,
  xKey,
  yKey,
  height = 320,
  className = "",
  emptyText = "No data for the selected period.",
  lineStroke = "#18181b",
  strokeWidth = 2,
  showDots = false,
  xTickFontSize = 11,
  yTickFontSize = 11,
  tooltipLabelFormatter,
  tooltipValueFormatter,
  fallbackWidth = 640,
}: Props<T>) {
  const safeData = Array.isArray(data) ? data : [];

  return (
    <div
      className={`rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-zinc-900">{title}</div>
        {subtitleRight ? (
          <div className="text-[11px] text-zinc-500">{subtitleRight}</div>
        ) : null}
      </div>

      {!safeData.length ? (
        <div className="mt-4 text-sm text-zinc-500">{emptyText}</div>
      ) : (
        <ChartContainer height={height} className="mt-4 w-full min-w-0">
          {({ w, h }: ChartSize) => {
            const W = Number.isFinite(w) && w > 0 ? w : fallbackWidth;
            const H = Number.isFinite(h) && h > 0 ? h : height;

            return (
              <LineChart
                width={W}
                height={H}
                data={safeData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis
                  dataKey={xKey as string}
                  tick={{ fontSize: xTickFontSize, fill: "#52525b" }}
                  axisLine={{ stroke: "#d4d4d8" }}
                  tickLine={{ stroke: "#d4d4d8" }}
                />
                <YAxis
                  tick={{ fontSize: yTickFontSize, fill: "#52525b" }}
                  axisLine={{ stroke: "#d4d4d8" }}
                  tickLine={{ stroke: "#d4d4d8" }}
                  allowDecimals={false}
                />
                <ReTooltip
                  labelFormatter={tooltipLabelFormatter}
                  formatter={tooltipValueFormatter}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 14,
                    color: "#18181b",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                  }}
                  labelStyle={{ color: "#3f3f46", fontWeight: 600 }}
                  itemStyle={{ color: "#18181b" }}
                  cursor={{ stroke: "#a1a1aa", strokeDasharray: "4 4" }}
                />
                <Line
                  type="monotone"
                  dataKey={yKey as string}
                  stroke={lineStroke}
                  dot={showDots}
                  activeDot={{
                    r: 5,
                    fill: lineStroke,
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  strokeWidth={strokeWidth}
                />
              </LineChart>
            );
          }}
        </ChartContainer>
      )}
    </div>
  );
}
