import type { User } from "./auth";
import { validateLoginCredentials } from "../utils/accountValidation";

export const SESSION_TOKEN_KEY = "token";

export type SessionSnapshot =
  | { status: "checking" | "anonymous" | "unavailable"; user: null }
  | { status: "authenticated"; user: User };

export type TokenStorage = {
  read: () => string | null;
  write: (token: string | null) => void;
};

export type SessionTransport = {
  me: (token: string, signal: AbortSignal) => Promise<unknown>;
  login: (email: string, password: string, signal: AbortSignal) => Promise<unknown>;
  logout: (token: string) => Promise<unknown>;
  status: (error: unknown) => number | undefined;
};

export class SessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SessionError";
  }
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== "object") return false;
  const user = value as Partial<User>;
  return (
    Number.isSafeInteger(user.id) &&
    typeof user.id === "number" && user.id > 0 &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    (user.role === "user" || user.role === "admin" || user.role === "super_admin") &&
    (user.permissions === undefined ||
      (Array.isArray(user.permissions) &&
        user.permissions.every((permission) => typeof permission === "string")))
  );
}

function isLoginPayload(value: unknown): value is { token: string; user: User } {
  if (!value || typeof value !== "object") return false;
  const data = value as { token?: unknown; user?: unknown };
  return typeof data.token === "string" && data.token.trim().length > 0 && isUser(data.user);
}

// Keep one token source. In browsers with unavailable storage, the session
// remains usable in memory for the current tab only.
export function createBrowserTokenStorage(): TokenStorage {
  let memory: string | null = null;
  let memoryOnly = false;
  return {
    read() {
      if (!memoryOnly && typeof window !== "undefined") {
        try {
          memory = window.localStorage.getItem(SESSION_TOKEN_KEY) || null;
        } catch {
          memoryOnly = true;
        }
      }
      return memory;
    },
    write(token) {
      memory = token;
      if (!memoryOnly && typeof window !== "undefined") {
        try {
          if (token) window.localStorage.setItem(SESSION_TOKEN_KEY, token);
          else window.localStorage.removeItem(SESSION_TOKEN_KEY);
        } catch {
          memoryOnly = true;
        }
      }
    },
  };
}

export function createAuthSession(storage: TokenStorage, transport: SessionTransport) {
  let token = storage.read();
  let snapshot: SessionSnapshot = token
    ? { status: "checking", user: null }
    : { status: "anonymous", user: null };

  const subscribers = new Set<() => void>();
  type Verification = { controller: AbortController; promise?: Promise<void> };
  let verification: Verification | null = null;
  let loginAttempt: AbortController | null = null;
  let logoutTask: Promise<void> | null = null;

  function publish(next: SessionSnapshot) {
    snapshot = next;
    subscribers.forEach((listener) => listener());
  }

  function cancelVerification() {
    verification?.controller.abort();
    verification = null;
  }

  function replaceCredential(next: string | null, state: SessionSnapshot, persist: boolean) {
    cancelVerification();
    loginAttempt?.abort();
    loginAttempt = null;
    token = next;
    if (persist) storage.write(next);
    publish(state);
  }

  function adoptStoredToken() {
    const stored = storage.read();
    if (stored === token) return;
    replaceCredential(
      stored,
      stored ? { status: "checking", user: null } : { status: "anonymous", user: null },
      false,
    );
  }

  function invalidate(expectedToken: string) {
    if (token !== expectedToken || loginAttempt) return;
    // A delayed response must not delete a newer credential from another tab.
    adoptStoredToken();
    if (token !== expectedToken) {
      void refresh();
      return;
    }
    replaceCredential(null, { status: "anonymous", user: null }, true);
  }

  function refresh(): Promise<void> {
    adoptStoredToken();
    if (!token || loginAttempt) return Promise.resolve();
    if (verification) return verification.promise ?? Promise.resolve();

    const expectedToken = token;
    const attempt: Verification = { controller: new AbortController() };
    verification = attempt;
    // Revalidate established sessions in the background without unmounting forms.
    // For an unverified session, never expose protected content.
    if (snapshot.status !== "authenticated" && snapshot.status !== "checking") {
      publish({ status: "checking", user: null });
    }

    attempt.promise = (async () => {
      try {
        const data = await transport.me(expectedToken, attempt.controller.signal);
        if (verification !== attempt || token !== expectedToken) return;
        if (storage.read() !== expectedToken) {
          void refresh();
          return;
        }
        if (!isUser(data)) throw new SessionError("Невалиден отговор за профила.");
        publish({ status: "authenticated", user: data });
      } catch (error) {
        if (verification !== attempt || token !== expectedToken) return;
        if (storage.read() !== expectedToken) {
          void refresh();
          return;
        }
        const status = transport.status(error);
        // /me is an authenticated endpoint without extra permission checks.
        if (status === 401 || status === 403) {
          invalidate(expectedToken);
        } else if (snapshot.status !== "authenticated") {
          publish({ status: "unavailable", user: null });
        }
      } finally {
        if (verification === attempt) verification = null;
      }
    })();
    return attempt.promise;
  }

  async function login(email: string, password: string): Promise<void> {
    const credentials = validateLoginCredentials(email, password);
    adoptStoredToken();
    if (loginAttempt) throw new SessionError("Входът вече се обработва.");
    cancelVerification();
    const attempt = new AbortController();
    loginAttempt = attempt;
    const previousToken = token;
    try {
      // The API revokes all existing tokens on logout. Finish that request
      // before a new login in the same tab, so it cannot revoke the new token.
      if (logoutTask) await logoutTask;
      if (loginAttempt !== attempt || storage.read() !== previousToken) {
        void refresh();
        throw new SessionError("Сесията е променена. Опитай отново.");
      }
      const result = await transport.login(credentials.email, credentials.password, attempt.signal);
      if (loginAttempt !== attempt || storage.read() !== previousToken) {
        void refresh();
        throw new SessionError("Сесията е променена. Опитай отново.");
      }
      if (!isLoginPayload(result)) throw new SessionError("Невалиден отговор при вход.");
      replaceCredential(result.token, { status: "authenticated", user: result.user }, true);
    } finally {
      if (loginAttempt === attempt) {
        loginAttempt = null;
        if (token) void refresh();
      }
    }
  }

  function logout(): Promise<void> {
    const pendingLogout = logoutTask;
    const previousToken = token;
    // Do not revoke a newly logged-in account in a different tab.
    adoptStoredToken();
    if (token !== previousToken) {
      void refresh();
      return Promise.resolve();
    }
    replaceCredential(null, { status: "anonymous", user: null }, true);
    if (!previousToken) return pendingLogout ?? Promise.resolve();

    // Local logout is immediate, even when the server is unreachable.
    const task = (pendingLogout ?? Promise.resolve())
      .then(() => transport.logout(previousToken))
      .then(() => undefined, () => undefined)
      .finally(() => {
        if (logoutTask === task) logoutTask = null;
      });
    logoutTask = task;
    return task;
  }

  return {
    subscribe(listener: () => void) {
      subscribers.add(listener);
      return () => { subscribers.delete(listener); };
    },
    getSnapshot: () => snapshot,
    getToken: () => token,
    refresh,
    login,
    logout,
    invalidate,
  };
}

// Only requests to known authenticated routes can invalidate a session.
// Public order, card and upload endpoints may use independent guest credentials.
export function isProtectedApiPath(path: string | null): boolean {
  return path !== null && /^\/(?:admin|dashboard|profile|cards|uploads)(?:\/|$)/.test(path);
}
