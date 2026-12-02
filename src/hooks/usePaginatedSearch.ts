import { useEffect, useState } from "react";

// Commit the search and reset pagination together, after typing stops.
export function usePaginatedSearch(delay = 350) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [search, delay]);

  return { search, setSearch, query, page, setPage };
}
