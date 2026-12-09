import { useEffect } from "react";

// Start an initial request and invalidate its result when the page unmounts.
export function useInitialLoad(load: (signal: AbortSignal) => Promise<void>) {
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
}
