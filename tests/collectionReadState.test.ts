import { describe, expect, it } from "vitest";
import { currentRead, startRead, type ReadState } from "../src/features/collections/readState";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
const describeError = () => "Грешка при зареждане.";
const loading = { status: "loading", data: null, error: null };

describe("request-scoped collection state", () => {
  it("starts with loading, not an empty success", () => {
    expect(currentRead({}, null)).toEqual(loading);
  });
  it("can show a genuinely empty successful collection", () => {
    const request = {};
    expect(currentRead(request, { request, state: { status: "ready", data: [], error: null } }))
      .toEqual({ status: "ready", data: [], error: null });
  });
  it("hides stale data and pagination immediately when filters change", () => {
    const snapshot = { request: {}, state: { status: "ready" as const, data: { last_page: 5 }, error: null } };
    expect(currentRead({}, snapshot)).toEqual(loading);
  });
  it("hides errors on refresh", () => {
    expect(currentRead({}, { request: {}, state: { status: "error", data: null, error: "Old" } }))
      .toEqual(loading);
  });
  it("does not revive an old result when returning to the same search", () => {
    const request = { q: "old" };
    const snapshot = { request, state: { status: "ready" as const, data: [1], error: null } };
    expect(currentRead({ q: "old" }, snapshot)).toEqual(loading);
  });
  it("keeps the active error distinct from empty data", () => {
    const request = {};
    const state = { status: "error" as const, data: null, error: "Unavailable" };
    expect(currentRead(request, { request, state })).toEqual(state);
  });
});

describe("cancellable collection reads", () => {
  it("publishes the successful result once", async () => {
    const events: ReadState<number[]>[] = [];
    const task = startRead(async () => [1, 2], state => events.push(state), describeError);
    await task.done;
    expect(events).toEqual([{ status: "ready", data: [1, 2], error: null }]);
  });
  it("passes the exact abort signal to the transport", async () => {
    const pending = deferred<number>();
    let observed: AbortSignal | undefined;
    const task = startRead(signal => { observed = signal; return pending.promise; }, () => {}, describeError);
    await Promise.resolve();
    expect(observed?.aborted).toBe(false);
    task.cancel();
    expect(observed?.aborted).toBe(true);
    pending.resolve(1);
    await task.done;
  });
  it("does not start a read cancelled before dispatch (StrictMode)", async () => {
    let calls = 0;
    const task = startRead(async () => ++calls, () => {}, describeError);
    task.cancel();
    await task.done;
    expect(calls).toBe(0);
  });
  it("ignores an older response even when the transport ignores cancellation", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const events: ReadState<string>[] = [];
    const old = startRead(() => first.promise, state => events.push(state), describeError);
    await Promise.resolve();
    old.cancel();
    const latest = startRead(() => second.promise, state => events.push(state), describeError);
    second.resolve("latest");
    await latest.done;
    first.resolve("old");
    await old.done;
    expect(events).toEqual([{ status: "ready", data: "latest", error: null }]);
  });
  it("ignores an old rejection after a newer success", async () => {
    const pending = deferred<number>();
    const events: ReadState<number>[] = [];
    const old = startRead(() => pending.promise, state => events.push(state), describeError);
    await Promise.resolve();
    old.cancel();
    const fresh = startRead(async () => 99, state => events.push(state), describeError);
    await fresh.done;
    pending.reject(new Error("Old failure"));
    await old.done;
    expect(events).toEqual([{ status: "ready", data: 99, error: null }]);
  });
  it("publishes current errors through the supplied formatter", async () => {
    const events: ReadState<number>[] = [];
    const reason = new Error("transport");
    const task = startRead<number>(async () => { throw reason; }, state => events.push(state),
      error => error === reason ? "Formatted" : "Unexpected");
    await task.done;
    expect(events).toEqual([{ status: "error", data: null, error: "Formatted" }]);
  });
  it("also handles synchronous exceptions from a loader", async () => {
    const events: ReadState<number>[] = [];
    const task = startRead<number>(() => { throw new Error("Sync"); }, state => events.push(state), describeError);
    await task.done;
    expect(events).toEqual([{ status: "error", data: null, error: describeError() }]);
  });
  it("does not publish after unmount", async () => {
    const pending = deferred<number>();
    const events: ReadState<number>[] = [];
    const task = startRead(() => pending.promise, state => events.push(state), describeError);
    await Promise.resolve();
    task.cancel();
    task.cancel();
    pending.resolve(8);
    await task.done;
    expect(events).toEqual([]);
  });
  it("does not format a cancelled failure", async () => {
    const pending = deferred<number>();
    let formatted = 0;
    const task = startRead(() => pending.promise, () => {}, () => { formatted++; return "error"; });
    await Promise.resolve();
    task.cancel();
    pending.reject(new Error("Cancelled"));
    await task.done;
    expect(formatted).toBe(0);
  });
});
