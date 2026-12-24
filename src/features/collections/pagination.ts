export type SearchPage = { query: string; page: number };

export function commitSearch(current: SearchPage, search: string): SearchPage {
  const query = search.trim();
  return query === current.query ? current : { query, page: 1 };
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
}

export function changePage(current: SearchPage, next: number | ((page: number) => number)): SearchPage {
  const page = typeof next === "function" ? next(current.page) : next;
  return !positiveInteger(page) || page === current.page ? current : { ...current, page };
}

/** Laravel may return an empty out-of-range page after a deletion or filter change.
 * Redirect only to a validated lower page; don't loop on inconsistent metadata. */
export function getPageRedirect(requested: number, response: unknown): number | null {
  const invalid = () => { throw new Error("Сървърът върна невалидна страница."); };
  if (!positiveInteger(requested) || !response || typeof response !== "object" || Array.isArray(response)) return invalid();
  const { current_page, last_page, total, data } = response as Record<string, unknown>;
  if (!positiveInteger(current_page) || !positiveInteger(last_page) ||
      typeof total !== "number" || !Number.isSafeInteger(total) || total < 0 ||
      !Array.isArray(data)) return invalid();
  const ids = new Set<number>();
  for (const item of data) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return invalid();
    const id: unknown = item.id;
    if (!positiveInteger(id) || ids.has(id)) return invalid();
    ids.add(id);
  }
  if (requested > last_page) {
    if (current_page !== requested && current_page !== last_page) return invalid();
    return last_page;
  }
  if (current_page !== requested) return invalid();
  return null;
}

/** A cancelled read must not even request a pagination correction. */
export async function readPage<T>(
  load: (signal: AbortSignal) => Promise<T>,
  page: number,
  signal: AbortSignal,
  redirectPage: (page: number) => void,
): Promise<T | null> {
  if (signal.aborted) return null;
  const result = await load(signal);
  if (signal.aborted) return null;
  const redirect = getPageRedirect(page, result);
  if (redirect === null) return result;
  redirectPage(redirect);
  return null;
}
