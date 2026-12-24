import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const user = { id: 1, name: "Customer", email: "customer@example.test", role: "user", permissions: [] };
const admin = { id: 2, name: "Admin", email: "admin@example.test", role: "admin", permissions: ["products.manage"] };

function response(config: InternalAxiosRequestConfig, data: unknown, status = 200): AxiosResponse {
  return { config, data, status, statusText: String(status), headers: {} };
}

function rejectStatus(config: InternalAxiosRequestConfig, status: number): never {
  throw new AxiosError("Test request failed", AxiosError.ERR_BAD_REQUEST, config, undefined, response(config, {}, status));
}

describe("authenticated API client", () => {
  let api: typeof import("../src/api/client").default;
  let session: typeof import("../src/api/client").authSession;
  let issuedTokens: number;

  beforeEach(async () => {
    vi.resetModules();
    const module = await import("../src/api/client");
    api = module.default;
    session = module.authSession;
    issuedTokens = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === "/login") {
        issuedTokens++;
        return response(config, { token: `token-${issuedTokens}`, user: issuedTokens === 1 ? user : admin });
      }
      return response(config, {});
    };
    await session.login(user.email, "legacy-password");
  });

  it("attaches the session token to protected and optional-auth public requests", async () => {
    const seen: unknown[] = [];
    api.defaults.adapter = async (config) => {
      seen.push(config.headers.get("Authorization"));
      return response(config, {});
    };
    await api.get("/profile");
    await api.post("/public/product-logo-upload");
    expect(seen).toEqual(["Bearer token-1", "Bearer token-1"]);
  });

  it("does not send an existing token with a login request or an absolute URL", async () => {
    const seen: unknown[] = [];
    api.defaults.adapter = async (config) => {
      seen.push(config.headers.get("Authorization"));
      return response(config, { token: "token-2", user: admin });
    };
    await session.login(admin.email, "password");
    await api.get("https://example.test/other-service");
    expect(seen).toEqual([undefined, undefined]);
  });

  it("clears the current session on a protected endpoint's 401", async () => {
    api.defaults.adapter = async (config) => rejectStatus(config, 401);
    await expect(api.get("/profile")).rejects.toThrow();
    expect(session.getToken()).toBeNull();
    expect(session.getSnapshot().status).toBe("anonymous");
  });

  it("rechecks /me on a permission denial, without treating 403 alone as logout", async () => {
    let finish!: (value: AxiosResponse) => void;
    let meConfig: InternalAxiosRequestConfig | undefined;
    api.defaults.adapter = async (config) => {
      if (config.url === "/me") {
        meConfig = config;
        return new Promise<AxiosResponse>((resolve) => { finish = resolve; });
      }
      return rejectStatus(config, 403);
    };
    await expect(api.get("/admin/products")).rejects.toThrow();
    expect(session.getSnapshot().user).toEqual(user);
    const refresh = session.refresh();
    if (!meConfig) throw new Error("Expected a /me request");
    expect(meConfig.url).toBe("/me");
    finish(response(meConfig, user));
    await refresh;
    expect(session.getToken()).toBe("token-1");
    expect(session.getSnapshot().user).toEqual(user);
  });

  it("clears the session if /me confirms that an account is disabled", async () => {
    api.defaults.adapter = async (config) => rejectStatus(config, 403);
    await expect(api.get("/admin/products")).rejects.toThrow();
    await session.refresh();
    expect(session.getToken()).toBeNull();
  });

  it.each([401, 403])("does not log out from public order endpoint status %s", async (status) => {
    api.defaults.adapter = async (config) => rejectStatus(config, status);
    await expect(api.get("/orders/123")).rejects.toThrow();
    expect(session.getToken()).toBe("token-1");
  });

  it.each([422, 429, 500, 503])("keeps the active session on unrelated HTTP status %s", async (status) => {
    api.defaults.adapter = async (config) => rejectStatus(config, status);
    await expect(api.get("/profile")).rejects.toThrow();
    expect(session.getToken()).toBe("token-1");
  });

  it("ignores an old token's delayed 401 after another successful login", async () => {
    let failOldRequest!: () => void;
    api.defaults.adapter = async (config) => {
      if (config.url === "/login") return response(config, { token: "token-2", user: admin });
      return new Promise<AxiosResponse>((_resolve, reject) => {
        failOldRequest = () => {
          try { rejectStatus(config, 401); } catch (error) { reject(error); }
        };
      });
    };
    const previousRequest = expect(api.get("/profile")).rejects.toThrow();
    await session.login(admin.email, "password");
    failOldRequest();
    await previousRequest;
    expect(session.getToken()).toBe("token-2");
    expect(session.getSnapshot().user).toEqual(admin);
  });

  it("sends logout with the outgoing token after local state has been cleared", async () => {
    let authorization: unknown;
    api.defaults.adapter = async (config) => {
      authorization = config.headers.get("Authorization");
      return response(config, {});
    };
    const logout = session.logout();
    expect(session.getToken()).toBeNull();
    await logout;
    expect(authorization).toBe("Bearer token-1");
  });
  it("does not forward credentials when the per-request base URL is overridden", async () => {
    api.defaults.adapter = async (config) => {
      expect(config.headers.get("Authorization")).toBeUndefined();
      expect(config.headers.get("X-Guest-Token")).toBeUndefined();
      expect(config.headers.get("Idempotency-Key")).toBeUndefined();
      return response(config, {});
    };
    await api.get("/profile", {
      baseURL: "https://outside.test/api",
      headers: { Authorization: "Bearer token-1", "X-Guest-Token": "guest", "Idempotency-Key": "order" },
    });
    expect(session.getToken()).toBe("token-1");
  });

  it("strips explicit authorization on absolute and ambiguous URLs", async () => {
    api.defaults.adapter = async (config) => {
      expect(config.headers.get("Authorization")).toBeUndefined();
      return response(config, {});
    };
    await api.get("https://outside.test/profile", { headers: { Authorization: "Bearer token-1" } });
    await api.get("/../profile", { headers: { Authorization: "Bearer token-1" } });
  });

  it("does not invalidate the current session on a foreign base URL's 401", async () => {
    api.defaults.adapter = async (config) => rejectStatus(config, 401);
    await expect(api.get("/profile", { baseURL: "https://outside.test/api" })).rejects.toThrow();
    expect(session.getToken()).toBe("token-1");
  });

  it("honors explicit anonymous request mode", async () => {
    api.defaults.adapter = async (config) => {
      expect(config.headers.get("Authorization")).toBe(false);
      return response(config, {});
    };
    await api.post("/public/inquiries", {}, { headers: { Authorization: false } });
  });

});
