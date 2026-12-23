import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { getProductCategoryOptions } from "../src/api/adminCatalog";
import { getCardOwnerOptions } from "../src/api/adminCards";

vi.mock("../src/api/client", () => ({ default: { get: vi.fn() } }));

describe("permission-scoped administration selectors", () => {
  beforeEach(() => { vi.resetAllMocks(); });

  it("uses the products lookup, not the categories management endpoint", async () => {
    const data = [{ id: 1, name: "Example category" }];
    vi.mocked(api.get).mockResolvedValueOnce({ data });
    expect(await getProductCategoryOptions()).toEqual(data);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/products/category-options");
  });

  it("uses the cards owner lookup when the staff member has no email access", async () => {
    const data = [{ id: 1, name: "Example customer" }];
    vi.mocked(api.get).mockResolvedValueOnce({ data });
    expect(await getCardOwnerOptions()).toEqual(data);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/cards/owner-options");
  });

  it("preserves the email label data when the API permits it", async () => {
    const data = [{ id: 1, name: "Example customer", email: "customer@example.test" }];
    vi.mocked(api.get).mockResolvedValueOnce({ data });
    expect(await getCardOwnerOptions()).toEqual(data);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/cards/owner-options");
  });

  it("does not fall back to a broader management API on denied access", async () => {
    const denied = new Error("Forbidden");
    vi.mocked(api.get).mockRejectedValueOnce(denied);
    await expect(getCardOwnerOptions()).rejects.toBe(denied);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/cards/owner-options");
    vi.mocked(api.get).mockClear().mockRejectedValueOnce(denied);
    await expect(getProductCategoryOptions()).rejects.toBe(denied);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/products/category-options");
  });
});
