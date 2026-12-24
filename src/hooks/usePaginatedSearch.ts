import { useCallback, useEffect, useState, type SetStateAction } from "react";
import { changePage, commitSearch, type SearchPage } from "../features/collections/pagination";

// Commit the trimmed search and reset pagination atomically, only when it changes.
export function usePaginatedSearch(delay = 350) {
  const [search, setSearch] = useState("");
  const [state, setState] = useState<SearchPage>({ query: "", page: 1 });
  const setPage = useCallback((next: SetStateAction<number>) => {
    setState(current => changePage(current, next));
  }, []);

  const commitNow = useCallback(() => {
    setState(current => commitSearch(current, search));
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState(current => commitSearch(current, search));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [search, delay]);

  return { search, setSearch, query: state.query, page: state.page, setPage, commitNow };
}
