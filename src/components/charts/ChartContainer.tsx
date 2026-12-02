// src/components/charts/ChartContainer.tsx
import React from "react";

export type ChartSize = { w: number; h: number };

type Props = {
  /** Fixed height in px for the chart area (recommended). */
  height?: number;
  /** Optional min-height in px. */
  minHeight?: number;
  className?: string;
  children: (size: ChartSize) => React.ReactNode;
};

/**
 * ChartContainer fixes the common Recharts warning:
 * "The width(-1) and height(-1) of chart should be greater than 0"
 *
 * It measures its own size via ResizeObserver and renders children only when
 * width/height are > 0.
 */
export default function ChartContainer({
  height = 288,
  minHeight,
  className,
  children,
}: Props) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [size, setSize] = React.useState<ChartSize>({ w: 0, h: 0 });

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      const w = Math.floor(cr.width);
      const h = Math.floor(cr.height);
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hStyle = height ? { height } : undefined;
  const mh = minHeight ?? height;

  return (
    <div
      ref={ref}
      className={className ?? "w-full min-w-0"}
      style={{ ...hStyle, minHeight: mh }}
    >
      {size.w > 0 && size.h > 0 ? children(size) : null}
    </div>
  );
}
