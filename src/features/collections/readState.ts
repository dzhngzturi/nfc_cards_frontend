/** A read result is visible only to the exact request that started it. */
export type ReadState<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: T; error: null }
  | { status: "error"; data: null; error: string };

export type ReadSnapshot<T> = {
  request: object;
  state: ReadState<T>;
};

export function currentRead<T>(request: object, snapshot: ReadSnapshot<T> | null): ReadState<T> {
  return snapshot && snapshot.request === request
    ? snapshot.state
    : { status: "loading", data: null, error: null };
}

/** Abort both the transport and publication, even for an adapter that ignores the signal. */
export function startRead<T>(
  load: (signal: AbortSignal) => Promise<T>,
  publish: (result: ReadState<T>) => void,
  describeError: (error: unknown) => string,
) {
  const controller = new AbortController();
  const { signal } = controller;

  const done = (async () => {
    // Defer startup until after effect setup; StrictMode cleanup can cancel it.
    await Promise.resolve();
    if (signal.aborted) return;
    let data: T;
    try {
      data = await load(signal);
    } catch (error) {
      if (!signal.aborted) publish({ status: "error", data: null, error: describeError(error) });
      return;
    }
    if (!signal.aborted) publish({ status: "ready", data, error: null });
  })();

  return { cancel: () => controller.abort(), done };
}
