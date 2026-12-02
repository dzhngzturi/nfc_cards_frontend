export function formatPrice(cents: number | null | undefined, currency = "EUR"): string {
  return new Intl.NumberFormat("bg-BG", { style: "currency", currency }).format(
    (cents ?? 0) / 100,
  );
}

export function formatEURFromCents(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`;
}
