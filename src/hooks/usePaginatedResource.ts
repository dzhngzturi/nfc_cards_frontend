import { useCallback, type Dispatch, type SetStateAction } from "react";
import { readPage } from "../features/collections/pagination";
import { useRemoteResource } from "./useRemoteResource";

export function usePaginatedResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  page: number,
  setPage: Dispatch<SetStateAction<number>>,
  fallback: string,
) {
  const loadPage = useCallback((signal: AbortSignal) => readPage(
    load, page, signal, redirect => {
      setPage(current => current === page ? redirect : current);
    },
  ), [load, page, setPage]);

  const result = useRemoteResource(loadPage, fallback);
  return {
    data: result.data,
    error: result.error,
    loading: result.status === "loading" || (result.status === "ready" && result.data === null),
    refresh: result.refresh,
  };
}
