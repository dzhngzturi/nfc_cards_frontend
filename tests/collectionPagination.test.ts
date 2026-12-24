import { describe, expect, it } from "vitest";
import { changePage, commitSearch, getPageRedirect, readPage } from "../src/features/collections/pagination";

const page = (current_page = 1, last_page = 3, total = 41, data: unknown[] = [{ id: 1 }]) =>
  ({ current_page, last_page, total, data });

describe("atomic search and pagination", () => {
  it("trims a new search and changes page in one update", () => {
    expect(commitSearch({ query: "", page: 5 }, " test ")).toEqual({ query: "test", page: 1 });
  });
  it("does not reset pagination for whitespace-only edits", () => {
    const current = { query: "test", page: 5 };
    expect(commitSearch(current, "  test  ")).toBe(current);
  });
  it("does not reset pagination after the initial empty debounce", () => {
    const current = { query: "", page: 2 };
    expect(commitSearch(current, "")).toBe(current);
  });
  it("resets the page when removing a committed search", () => {
    expect(commitSearch({ query: "test", page: 5 }, " ")).toEqual({ query: "", page: 1 });
  });
  it("keeps search when changing page", () => {
    expect(changePage({ query: "test", page: 3 }, 2)).toEqual({ query: "test", page: 2 });
  });
  it("uses the current page for functional updates", () => {
    expect(changePage({ query: "test", page: 3 }, n => n + 1)).toEqual({ query: "test", page: 4 });
  });
  for (const next of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    it(`ignores invalid page ${next}`, () => {
      const current = { query: "", page: 2 };
      expect(changePage(current, next)).toBe(current);
    });
  }
  it("does not allocate new state for the same page", () => {
    const current = { query: "", page: 2 };
    expect(changePage(current, 2)).toBe(current);
  });
});

describe("validated Laravel pagination", () => {
  it("accepts the requested page", () => expect(getPageRedirect(2, page(2))).toBe(null));
  it("accepts the last page", () => expect(getPageRedirect(3, page(3))).toBe(null));
  it("accepts a valid empty collection", () => expect(getPageRedirect(1, page(1, 1, 0, []))).toBe(null));
  it("handles deletion of the last row of the last page", () => {
    expect(getPageRedirect(4, page(4, 3, 60, []))).toBe(3);
  });
  it("handles a server-clamped page", () => expect(getPageRedirect(4, page(3))).toBe(3));
  it("returns to the first page when all rows are removed", () => {
    expect(getPageRedirect(8, page(8, 1, 0, []))).toBe(1);
  });
  it("rejects an unrelated current page", () => expect(() => getPageRedirect(2, page(1))).toThrow());
  it("rejects an unrelated current page during correction", () => expect(() => getPageRedirect(6, page(2))).toThrow());
  const malformed: unknown[] = [
    null, undefined, [], {}, "text",
    { ...page(), current_page: "1" },
    { ...page(), current_page: 0 },
    { ...page(), last_page: 0 },
    { ...page(), last_page: -1 },
    { ...page(), last_page: 2.5 },
    { ...page(), last_page: Infinity },
    { ...page(), total: -1 },
    { ...page(), total: "41" },
    { ...page(), total: NaN },
    { ...page(), data: {} },
    { ...page(), data: [null] },
    { ...page(), data: ["row"] },
    { ...page(), data: [{}] },
    { ...page(), data: [{ id: "1" }] },
    { ...page(), data: [{ id: 0 }] },
    { ...page(), data: [{ id: 1 }, { id: 1 }] },
    { ...page(), data: new Array(1) },
  ];
  malformed.forEach((value, index) => {
    it(`rejects malformed paginator ${index + 1}`, () => expect(() => getPageRedirect(1, value)).toThrow());
  });
});

describe("paginated read transitions", () => {
  it("keeps all extra metadata on a valid result", async () => {
    const value = { ...page(), statistics: { total: 45 } };
    const result = await readPage(async () => value, 1, new AbortController().signal, () => {});
    expect(result).toBe(value);
  });
  it("requests a lower page without exposing the out-of-range data", async () => {
    const redirects: number[] = [];
    const result = await readPage(async () => page(4, 3), 4, new AbortController().signal, n => redirects.push(n));
    expect(result).toBe(null);
    expect(redirects).toEqual([3]);
  });
  it("does not redirect a cancelled request", async () => {
    const controller = new AbortController();
    const redirects: number[] = [];
    const result = await readPage(async () => {
      controller.abort();
      return page(4, 3);
    }, 4, controller.signal, n => redirects.push(n));
    expect(result).toBe(null);
    expect(redirects).toEqual([]);
  });
  it("does not dispatch an already aborted request", async () => {
    const controller = new AbortController();
    controller.abort();
    let calls = 0;
    expect(await readPage(async () => { calls++; return page(); }, 1, controller.signal, () => {})).toBe(null);
    expect(calls).toBe(0);
  });
  it("rejects malformed metadata rather than redirecting", async () => {
    const redirects: number[] = [];
    let failed = false;
    try {
      await readPage(async () => page(4, 0), 4, new AbortController().signal, n => redirects.push(n));
    } catch { failed = true; }
    expect(failed).toBe(true);
    expect(redirects).toEqual([]);
  });
});
