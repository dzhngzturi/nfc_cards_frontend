import { useCallback, useEffect, useRef, useState } from "react";
import { getApiValidationErrorMessage } from "../api/errors";

// A failed reload is an explicit unavailable state, not an empty catalog.
// The previous snapshot is retained in memory but never actionable on failure.
export function useCatalogCollection<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const generation = useRef({ value: 0 });

  const reload = useCallback(() => {
    const tracker = generation.current;
    const current = ++tracker.value;

    // Always settle the load asynchronously, including synchronous exceptions
    // from a loader. State is updated only by the settled request.
    return Promise.resolve().then(load).then(
      result => {
        if (current !== tracker.value) return false;
        setData(result);
        setError("");
        setStatus("ready");
        return true;
      },
      (err: unknown) => {
        if (current !== tracker.value) return false;
        setError(getApiValidationErrorMessage(err, "Каталогът не може да бъде зареден."));
        setStatus("error");
        return false;
      }
    );
  }, [load]);

  useEffect(() => {
    const tracker = generation.current;
    void reload();
    return () => { tracker.value++; };
  }, [reload]);

  return { data, status, error, reload };
}
