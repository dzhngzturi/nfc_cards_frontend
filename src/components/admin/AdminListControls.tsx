import type { ReactNode, Dispatch, SetStateAction } from "react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";

type StatItem = { label: string; value?: number; tone?: "success" | "danger" };

export function AdminStatCards({ items }: { items: StatItem[] }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ label, value, tone }) => (
        <Card
          key={label}
          className="rounded-2xl border-zinc-200 bg-white p-5 shadow-none"
        >
          <p className="text-sm text-zinc-500">{label}</p>
          <p
            className={`mt-2 text-3xl font-bold tabular-nums ${tone === "success" ? "text-emerald-700" : tone === "danger" ? "text-red-700" : "text-zinc-900"}`}
          >
            {value ?? "—"}
          </p>
        </Card>
      ))}
    </div>
  );
}

type FilterOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

export function AdminStatusFilters<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Филтриране по статус"
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={value === option.value ? "default" : "outline"}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined ? ` (${option.count})` : ""}
        </Button>
      ))}
    </div>
  );
}

// Shared navigation; callers retain their existing layout and visual styles.
export function AdminPaginationButton({
  direction,
  page,
  lastPage,
  setPage,
  busy = false,
  className,
  children,
}: {
  direction: "previous" | "next";
  page: number;
  lastPage: number;
  setPage: Dispatch<SetStateAction<number>>;
  busy?: boolean;
  className: string;
  children: ReactNode;
}) {
  const previous = direction === "previous";
  return (
    <button
      type="button"
      aria-label={previous ? "Предишна страница" : "Следваща страница"}
      disabled={busy || (previous ? page <= 1 : page >= lastPage)}
      onClick={() =>
        setPage((value) =>
          previous ? Math.max(1, value - 1) : Math.min(lastPage, value + 1),
        )
      }
      className={className}
    >
      {children}
    </button>
  );
}
