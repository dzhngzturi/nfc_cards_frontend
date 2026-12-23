type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputClass: string;
  disabled?: boolean;
};

// Use text + decimal keyboard to preserve exactly what was typed (including
// a Bulgarian decimal comma). The shared money parser validates on submit.
export default function CatalogPriceField({
  label,
  value,
  onChange,
  inputClass,
  disabled,
}: Props) {
  return (
    <label className="space-y-2 text-sm font-semibold">
      <span>{label}</span>
      <input
        required
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="0,00"
        disabled={disabled}
        className={inputClass}
      />
    </label>
  );
}
