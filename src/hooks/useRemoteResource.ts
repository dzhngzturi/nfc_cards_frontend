import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { getOperationErrorMessage } from "../api/errors";
import { currentRead, startRead, type ReadSnapshot } from "../features/collections/readState";

/** Supply a stable loader (useCallback when it depends on filters).
 * A refresh creates a new request identity, not a call to an old captured loader. */
export function useRemoteResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  fallback: string,
) {
  const [revision, setRevision] = useState(0);
  const request = useMemo(() => ({ load, revision, fallback }), [load, revision, fallback]);
  const [snapshot, setSnapshot] = useState<ReadSnapshot<T> | null>(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  // Cancel at commit when filters change, before a stale read can redirect pagination.
  useLayoutEffect(() => {
    const task = startRead(
      request.load,
      state => setSnapshot({ request, state }),
      error => getOperationErrorMessage(error, request.fallback),
    );
    return task.cancel;
  }, [request]);

  return { ...currentRead(request, snapshot), refresh };
}
