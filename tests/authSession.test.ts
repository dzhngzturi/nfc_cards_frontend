import { describe, expect, it, vi } from "vitest";
import {
  createAuthSession,
  createBrowserTokenStorage,
  isProtectedApiPath,
  type SessionTransport,
} from "../src/context/session";

const customer = { id: 1, name: "Customer", email: "customer@example.test", role: "user", permissions: [] };
const admin = { id: 2, name: "Admin", email: "admin@example.test", role: "admin", permissions: ["products.manage"] };
const failure = (status?: number) => ({ status });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function fixture(initialToken: string | null = "old") {
  let storedToken = initialToken;
  const storage = {
    read: () => storedToken,
    write: vi.fn((token: string | null) => { storedToken = token; }),
  };
  const transport = {
    me: vi.fn<SessionTransport["me"]>().mockResolvedValue(customer),
    login: vi.fn<SessionTransport["login"]>().mockResolvedValue({ token: "new", user: admin }),
    logout: vi.fn<SessionTransport["logout"]>().mockResolvedValue(undefined),
    status: (error: unknown) => (error as { status?: number })?.status,
  };
  const session = createAuthSession(storage, transport);
  return { session, transport, storage, changeStorage: (token: string | null) => { storedToken = token; } };
}

describe("authentication session", () => {
  it("does not fetch /me for a guest", async () => {
    const { session, transport } = fixture(null);
    await session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "anonymous", user: null });
    expect(transport.me).not.toHaveBeenCalled();
  });

  it("keeps the dashboard blocked until /me has verified a stored token", async () => {
    const { session, transport } = fixture();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    const task = session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "checking", user: null });
    pending.resolve(customer);
    await task;
    expect(session.getSnapshot()).toEqual({ status: "authenticated", user: customer });
  });

  it.each([undefined, 429, 500, 503])("keeps a token on temporary /me failure (%s) and supports retry", async (status) => {
    const { session, transport, storage } = fixture();
    transport.me.mockRejectedValueOnce(failure(status));
    await session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "unavailable", user: null });
    expect(storage.read()).toBe("old");
    expect(storage.write).not.toHaveBeenCalled();
    await session.refresh();
    expect(session.getSnapshot().status).toBe("authenticated");
  });

  it.each([401, 403])("clears a token when /me definitively denies access (%s)", async (status) => {
    const { session, transport, storage } = fixture();
    transport.me.mockRejectedValueOnce(failure(status));
    await session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "anonymous", user: null });
    expect(storage.read()).toBeNull();
  });

  it("deduplicates concurrent verification (including StrictMode setup and focus events)", async () => {
    const { session, transport } = fixture();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    const first = session.refresh();
    const second = session.refresh();
    expect(transport.me).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);
    pending.resolve(customer);
    await first;
  });

  it("updates permissions on a background refresh without clearing the current profile mid-request", async () => {
    const { session, transport } = fixture();
    transport.me.mockResolvedValueOnce(admin);
    await session.refresh();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    const task = session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "authenticated", user: admin });
    pending.resolve({ ...admin, permissions: [] });
    await task;
    expect(session.getSnapshot().user?.permissions).toEqual([]);
  });

  it("keeps the last verified session on a transient background failure", async () => {
    const { session, transport, storage } = fixture();
    await session.refresh();
    transport.me.mockRejectedValueOnce(failure(503));
    await session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "authenticated", user: customer });
    expect(storage.read()).toBe("old");
  });

  it("treats a malformed /me success as unverified, not authenticated", async () => {
    const { session, transport, storage } = fixture();
    transport.me.mockResolvedValueOnce({ role: "super_admin" });
    await session.refresh();
    expect(session.getSnapshot().status).toBe("unavailable");
    expect(storage.read()).toBe("old");
  });

  it("accepts a legacy password literally and saves a verified login response", async () => {
    const { session, transport, storage } = fixture(null);
    await session.login("admin@example.test", " old ");
    expect(transport.login).toHaveBeenCalledWith("admin@example.test", " old ", expect.any(AbortSignal));
    expect(session.getSnapshot()).toEqual({ status: "authenticated", user: admin });
    expect(storage.read()).toBe("new");
  });

  it("does not save a token from a malformed login response", async () => {
    const { session, transport, storage } = fixture(null);
    transport.login.mockResolvedValueOnce({ token: "new", user: { role: "super_admin" } });
    await expect(session.login("x@example.test", "password")).rejects.toThrow();
    expect(storage.read()).toBeNull();
    expect(session.getSnapshot().status).toBe("anonymous");
  });

  it("blocks simultaneous login submissions", async () => {
    const { session, transport } = fixture(null);
    const pending = deferred<unknown>();
    transport.login.mockReturnValueOnce(pending.promise);
    const first = session.login("x@example.test", "password");
    await expect(session.login("y@example.test", "password")).rejects.toThrow();
    expect(transport.login).toHaveBeenCalledTimes(1);
    pending.resolve({ token: "new", user: admin });
    await first;
  });

  it("ignores an old /me error after successful login", async () => {
    const { session, transport, storage } = fixture();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    const oldRequest = session.refresh();
    await session.login("admin@example.test", "password");
    pending.reject(failure(401));
    await oldRequest;
    expect(storage.read()).toBe("new");
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("ignores a stale 401 from a previous token", async () => {
    const { session, storage } = fixture();
    await session.login("admin@example.test", "password");
    session.invalidate("old");
    expect(storage.read()).toBe("new");
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("invalidates the current token on a protected 401", async () => {
    const { session, storage } = fixture();
    await session.refresh();
    session.invalidate("old");
    expect(storage.read()).toBeNull();
    expect(session.getSnapshot().status).toBe("anonymous");
  });

  it("does not restore an outdated /me response after local logout", async () => {
    const { session, transport, storage } = fixture();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    const oldRequest = session.refresh();
    const logout = session.logout();
    expect(storage.read()).toBeNull();
    expect(session.getSnapshot().status).toBe("anonymous");
    pending.resolve(customer);
    await Promise.all([oldRequest, logout]);
    expect(session.getSnapshot().user).toBeNull();
    expect(transport.logout).toHaveBeenCalledWith("old");
  });

  it("clears local state even if the logout request fails", async () => {
    const { session, transport, storage } = fixture();
    transport.logout.mockRejectedValueOnce(failure(503));
    await session.logout();
    expect(storage.read()).toBeNull();
    expect(session.getSnapshot().status).toBe("anonymous");
  });

  it("waits for the previous logout request before issuing a new login", async () => {
    const { session, transport } = fixture();
    const pending = deferred<unknown>();
    transport.logout.mockReturnValueOnce(pending.promise);
    const logout = session.logout();
    const login = session.login("admin@example.test", "password");
    await Promise.resolve();
    expect(transport.login).not.toHaveBeenCalled();
    pending.resolve(undefined);
    await Promise.all([logout, login]);
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("does not restore a login response after logout during login", async () => {
    const { session, transport, storage } = fixture(null);
    const pending = deferred<unknown>();
    transport.login.mockReturnValueOnce(pending.promise);
    const login = session.login("admin@example.test", "password");
    const rejected = expect(login).rejects.toThrow();
    await session.logout();
    pending.resolve({ token: "new", user: admin });
    await rejected;
    expect(storage.read()).toBeNull();
  });

  it("clears the current profile when a different tab logs out", async () => {
    const { session, changeStorage } = fixture();
    await session.refresh();
    changeStorage(null);
    await session.refresh();
    expect(session.getSnapshot().status).toBe("anonymous");
  });

  it("blocks old protected content and verifies a new token from another tab", async () => {
    const { session, transport, changeStorage } = fixture();
    await session.refresh();
    const pending = deferred<unknown>();
    transport.me.mockReturnValueOnce(pending.promise);
    changeStorage("other-tab");
    const refresh = session.refresh();
    expect(session.getSnapshot()).toEqual({ status: "checking", user: null });
    expect(session.getToken()).toBe("other-tab");
    pending.resolve(admin);
    await refresh;
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("does not delete another tab's new token even before the storage event arrives", async () => {
    const { session, transport, storage, changeStorage } = fixture();
    await session.refresh();
    transport.me.mockResolvedValueOnce(admin);
    changeStorage("other-tab");
    session.invalidate("old");
    await session.refresh();
    expect(storage.read()).toBe("other-tab");
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("works with memory storage in a non-browser environment", () => {
    const storage = createBrowserTokenStorage();
    storage.write("token");
    expect(storage.read()).toBe("token");
    storage.write(null);
    expect(storage.read()).toBeNull();
  });
});

describe("protected API paths", () => {
  it.each(["/admin/products", "/dashboard/leads", "/profile/avatar", "/cards", "/uploads"])(
    "recognizes authenticated routes: %s", (path) => expect(isProtectedApiPath(path)).toBe(true),
  );
  it.each(["/login", "/me", "/logout", "/products", "/orders/123", "/orders/confirm", "/public/cards/example", "/public/product-logo-upload", null])(
    "does not invalidate a session from endpoint %s", (path) => expect(isProtectedApiPath(path)).toBe(false),
  );
});
