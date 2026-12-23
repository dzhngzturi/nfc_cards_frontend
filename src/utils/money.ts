// Shared with Laravel App\Support\OrderMoneyLimits (unsigned INT columns).
export const MAX_MONEY_CENTS = 4_294_967_295;

export class MoneyValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyValidationError";
  }
}

export function isValidMoneyCents(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_MONEY_CENTS;
}

function integerCentsToDecimal(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function assertValidMoneyCents(value: unknown): asserts value is number {
  if (typeof value === "number" && value > MAX_MONEY_CENTS) {
    const maximum = integerCentsToDecimal(MAX_MONEY_CENTS).replace(".", ",");
    throw new MoneyValidationError(`Цената не може да надвишава ${maximum} €.`);
  }
  if (!isValidMoneyCents(value)) {
    throw new MoneyValidationError("Цената трябва да бъде валидна неотрицателна сума в цели центове.");
  }
}

// Parse euros from a text field without coercing empty input to zero,
// accepting exponent notation, or silently rounding fractional cents.
export function decimalToCents(value: unknown): number {
  if (typeof value !== "string" || value.trim() === "") {
    throw new MoneyValidationError("Въведи цена.");
  }

  const text = value.trim();
  if (!/^[0-9]+(?:[.,][0-9]{1,2})?$/.test(text)) {
    throw new MoneyValidationError("Въведи неотрицателна цена с до два знака след точката или запетаята.");
  }

  const [whole, fraction = ""] = text.split(/[.,]/);
  // Only ASCII decimal digits reach Number(), and all valid prices are
  // well inside the exact integer range of JavaScript. No fractional
  // floating-point multiplication is used.
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  assertValidMoneyCents(cents);
  // Return ordinary JSON integers. In particular, zero remains valid.
  return cents;
}

// Do not turn missing/invalid server values into a free product on edit.
export function centsToPriceInput(value: unknown): string {
  return isValidMoneyCents(value) ? integerCentsToDecimal(value) : "";
}
