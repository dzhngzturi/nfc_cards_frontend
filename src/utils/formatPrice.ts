export function decimalToCents(value: string): number {
  return Math.round(Number(value.replace(",", ".")) * 100);
}

export function centsToDecimal(
  cents: number | null | undefined,
): string {
  return ((cents ?? 0) / 100).toFixed(2);
}

export function formatPrice(
  cents: number | null | undefined,
  currency = "EUR",
): string {
  return new Intl.NumberFormat("bg-BG", {
    style: "currency",
    currency,
  }).format((cents ?? 0) / 100);
}

export function formatEURFromCents(cents: number): string {
  return `${centsToDecimal(cents)} €`;
}