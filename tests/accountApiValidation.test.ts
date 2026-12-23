import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { createAdminUser } from "../src/api/adminUsers";
import { createAdminStaff, updateAdminStaff } from "../src/api/adminStaff";
import { getAccountFormErrorMessage } from "../src/api/errors";
import { AccountValidationError } from "../src/utils/accountValidation";
import { createAuthSession, type SessionTransport } from "../src/context/session";

vi.mock("../src/api/client", () => ({ default: { post: vi.fn(), patch: vi.fn() } }));

const details = { name: "  Иван  ", email: " Client@example.test " };
const createCustomer = (password: string) => createAdminUser({ ...details, password, role: "user" });
const createStaff = (password: string) => createAdminStaff({ ...details, password, permissions: ["products.manage"] });

describe("new customer and staff API payloads", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each(["", "short", "я".repeat(37), "😀".repeat(11), "A".repeat(73), "Password123456\0"])(
    "sends neither creation request for an invalid password (%#)",
    async (password) => {
      await expect(createCustomer(password)).rejects.toMatchObject({ field: "password" });
      await expect(createStaff(password)).rejects.toMatchObject({ field: "password" });
      expect(api.post).not.toHaveBeenCalled();
    },
  );

  it("sends a customer's manually provided password verbatim", async () => {
    const password = "  MyPassword123  ";
    await createCustomer(password);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/users", {
      name: "Иван", email: "Client@example.test", password, role: "user",
    });
  });

  it("sends a staff member's manually provided UTF-8 boundary password verbatim", async () => {
    const password = "я".repeat(36);
    await createStaff(password);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/staff", {
      name: "Иван", email: "Client@example.test", password, permissions: ["products.manage"],
    });
  });

  it("does not send invalid account details", async () => {
    await expect(createAdminUser({ name: " ", email: "test@example.test", password: "Abcd12345678", role: "user" }))
      .rejects.toMatchObject({ field: "name" });
    await expect(createAdminStaff({ name: "Ivan", email: "invalid", password: "Abcd12345678", permissions: [] }))
      .rejects.toMatchObject({ field: "email" });
    expect(api.post).not.toHaveBeenCalled();
  });

  it("edits staff details without changing password or permissions", async () => {
    await updateAdminStaff(10, details);
    expect(api.patch).toHaveBeenCalledExactlyOnceWith("/admin/staff/10", {
      name: "Иван", email: "Client@example.test",
    });
  });

  it("rejects invalid edits before requesting the API", async () => {
    await expect(updateAdminStaff(10, { name: " ", email: "test@example.test" })).rejects.toMatchObject({ field: "name" });
    expect(api.patch).not.toHaveBeenCalled();
  });
});

describe("credential form errors", () => {
  it("shows a known local validation message", () => {
    expect(getAccountFormErrorMessage(new AccountValidationError("password", "Паролата е задължителна."), "fallback"))
      .toBe("Паролата е задължителна.");
  });
  it("shows Laravel's field error on 422", () => {
    const error = {
      isAxiosError: true,
      response: { status: 422, data: { message: "Invalid data", errors: { email: ["Имейлът вече се използва."] } } },
    };
    expect(getAccountFormErrorMessage(error, "fallback")).toBe("Имейлът вече се използва.");
  });
  it("does not expose raw transport errors or server debug responses", () => {
    const secret = "secret-request-value";
    const error = { isAxiosError: true, config: { data: secret }, response: { status: 500, data: { message: secret } } };
    expect(getAccountFormErrorMessage(error, "fallback")).toBe("fallback");
    expect(getAccountFormErrorMessage(new Error(secret), "fallback")).toBe("fallback");
  });
});

function sessionFixture() {
  const storage = { read: () => null, write: vi.fn() };
  const transport: SessionTransport = {
    me: vi.fn(),
    login: vi.fn().mockResolvedValue({
      token: "new",
      user: { id: 1, name: "Customer", email: "Client@example.test", role: "user", permissions: [] },
    }),
    logout: vi.fn(),
    status: () => undefined,
  };
  return { session: createAuthSession(storage, transport), transport, storage };
}

describe("login is compatible with legacy passwords", () => {
  it.each(["", "a".repeat(4097), "я".repeat(2049), "abc\0"])("rejects an invalid login password before transport (%#)", async (password) => {
    const { session, transport, storage } = sessionFixture();
    await expect(session.login("Client@example.test", password)).rejects.toMatchObject({ field: "password" });
    expect(transport.login).not.toHaveBeenCalled();
    expect(storage.write).not.toHaveBeenCalled();
  });
  it("rejects an invalid login email before transport", async () => {
    const { session, transport } = sessionFixture();
    await expect(session.login("invalid", "password")).rejects.toMatchObject({ field: "email" });
    expect(transport.login).not.toHaveBeenCalled();
  });
  it.each(["old", "  password  ", "a".repeat(73), "я".repeat(2048)])(
    "sends a supported legacy password unchanged (%#)",
    async (password) => {
      const { session, transport } = sessionFixture();
      await session.login(" Client@example.test ", password);
      expect(transport.login).toHaveBeenCalledExactlyOnceWith("Client@example.test", password, expect.any(AbortSignal));
      expect(session.getSnapshot().status).toBe("authenticated");
    },
  );
});
