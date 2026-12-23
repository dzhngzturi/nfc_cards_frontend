import { NEW_PASSWORD_HINT } from "../../utils/accountValidation";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  inputClass: string;
  labelClass?: string;
  disabled?: boolean;
};

// Use the shared Unicode/UTF-8 validator on submit instead of HTML
// minLength/maxLength, which count UTF-16 code units.
export default function NewAccountPasswordField({
  id,
  value,
  onChange,
  inputClass,
  labelClass,
  disabled,
}: Props) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Парола
      </label>
      <input
        id={id}
        className={inputClass}
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Въведи парола"
        autoComplete="new-password"
        aria-describedby={`${id}-hint`}
        required
        disabled={disabled}
      />
      <p id={`${id}-hint`} className="mt-1 text-xs text-zinc-500">
        {NEW_PASSWORD_HINT}
      </p>
    </div>
  );
}
