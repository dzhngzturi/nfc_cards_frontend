import axios from "axios";
import { getHttpStatus } from "./httpErrors";
import { getApiRequestPath } from "./requestScope";
import {
  createAuthSession,
  createBrowserTokenStorage,
  isProtectedApiPath,
} from "../context/session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: false,
  headers: { Accept: "application/json" },
});

const AUTH_TIMEOUT_MS = 15_000;

export const authSession = createAuthSession(createBrowserTokenStorage(), {
  me: async (token, signal) =>
    (await api.get<unknown>("/me", {
      headers: { Authorization: `Bearer ${token}` },
      timeout: AUTH_TIMEOUT_MS,
      signal,
    })).data,
  login: async (email, password, signal) =>
    (await api.post<unknown>("/login", { email, password }, {
      timeout: AUTH_TIMEOUT_MS,
      signal,
    })).data,
  logout: (token) => api.post("/logout", undefined, {
    headers: { Authorization: `Bearer ${token}` },
    timeout: AUTH_TIMEOUT_MS,
  }),
  status: getHttpStatus,
});

api.interceptors.request.use((config) => {
  const path = getApiRequestPath(config.url, config.baseURL, api.defaults.baseURL);
  if (path === null) {
    config.headers.delete("Authorization");
    config.headers.delete("X-Guest-Token");
    config.headers.delete("Idempotency-Key");
  } else if (path === "/login") {
    config.headers.delete("Authorization");
  } else if (!config.headers.has("Authorization")) {
    const token = authSession.getToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
}, undefined, { synchronous: true });

api.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const path = getApiRequestPath(error.config?.url, error.config?.baseURL, api.defaults.baseURL);
    const authorization = error.config?.headers?.get("Authorization");
    if (isProtectedApiPath(path) && typeof authorization === "string" &&
        authorization.startsWith("Bearer ")) {
      const expectedToken = authorization.slice("Bearer ".length);
      if (expectedToken === authSession.getToken()) {
        if (getHttpStatus(error) === 401) {
          authSession.invalidate(expectedToken);
        } else if (getHttpStatus(error) === 403) {
          // A permission denial is not an invalid session. Recheck /me.
          void authSession.refresh();
        }
      }
    }
  }
  return Promise.reject(error);
});

export default api;
