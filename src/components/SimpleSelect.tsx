import type { SelectHTMLAttributes } from "react";

type Option<V> = { value: V; label: string };

type SimpleSelectProps<V extends string | number> = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "value" | "onChange" | "children" | "multiple" | "defaultValue"
> & {
  value: V | "";
  onChange: (value: V) => void;
  options: Option<V>[];
  placeholder?: string;
};

export default function SimpleSelect<V extends string | number>({
  value,
  onChange,
  options,
  placeholder,
  className = "",
  ...props
}: SimpleSelectProps<V>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <select
      {...props}
      value={index < 0 ? "" : String(index)}
      onChange={(event) => {
        const option = options[Number(event.target.value)];
        if (event.target.value !== "" && option) onChange(option.value);
      }}
      className={`w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-800 disabled:opacity-50 ${className}`}
    >
      {index < 0 && (
        <option value="" disabled>
          {placeholder ?? "Избери…"}
        </option>
      )}
      {options.map((option, i) => (
        <option key={String(option.value)} value={String(i)}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
