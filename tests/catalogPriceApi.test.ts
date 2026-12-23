import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import {
  activateAdminProduct,
  deactivateAdminProduct,
  saveAdminProduct,
  saveAdminVariant,
  type ProductInput,
  type VariantInput,
} from "../src/api/adminCatalog";
import { getApiValidationErrorMessage } from "../src/api/errors";
import { decimalToCents, MAX_MONEY_CENTS, MoneyValidationError } from "../src/utils/money";

vi.mock("../src/api/client", () => ({
  default: { post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

const productFields = { name: "Card", type: "single_card", is_active: true };
const variantFields = { name: "Black", is_active: true };

describe("catalog API price validation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.post).mockResolvedValue({ data: { id: 1 } });
    vi.mocked(api.put).mockResolvedValue({ data: { id: 1 } });
    vi.mocked(api.patch).mockResolvedValue({ data: { id: 1 } });
    vi.mocked(api.delete).mockResolvedValue({ data: {} });
  });

  it.each([
    undefined, null, "", "3500", true, false, [100], -1, 12.5, NaN,
    Infinity, MAX_MONEY_CENTS + 1, Number.MAX_SAFE_INTEGER,
  ].map((value) => [value]))("blocks invalid prices across all four write operations (%#)", async (value) => {
    // Simulate malformed runtime values bypassing the TypeScript caller.
    const product = { ...productFields, price_cents: value } as ProductInput;
    const variant = { ...variantFields, price_cents: value } as VariantInput;

    await expect(saveAdminProduct(product)).rejects.toBeInstanceOf(MoneyValidationError);
    await expect(saveAdminProduct(product, 10)).rejects.toBeInstanceOf(MoneyValidationError);
    await expect(saveAdminVariant(10, variant)).rejects.toBeInstanceOf(MoneyValidationError);
    await expect(saveAdminVariant(10, variant, 20)).rejects.toBeInstanceOf(MoneyValidationError);
    expect(api.post).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it.each([0, 29, 3550, MAX_MONEY_CENTS])("preserves integer price %d in all four valid API operations", async (price_cents) => {
    const product = { ...productFields, price_cents };
    const variant = { ...variantFields, price_cents };

    await saveAdminProduct(product);
    await saveAdminProduct(product, 10);
    await saveAdminVariant(10, variant);
    await saveAdminVariant(10, variant, 20);

    expect(api.post).toHaveBeenNthCalledWith(1, "/admin/products", product);
    expect(api.put).toHaveBeenNthCalledWith(1, "/admin/products/10", product);
    expect(api.post).toHaveBeenNthCalledWith(2, "/admin/products/10/variants", variant);
    expect(api.put).toHaveBeenNthCalledWith(2, "/admin/products/10/variants/20", variant);
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(api.put).toHaveBeenCalledTimes(2);
  });

  it("sends a comma-decimal euro input as an integer, not a string", async () => {
    const price_cents = decimalToCents("35,55");
    await saveAdminProduct({ ...productFields, price_cents });
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/products", {
      ...productFields,
      price_cents: 3555,
    });
  });

  it("activates only the product status without sending a stale price or other fields", async () => {
    await activateAdminProduct(10);
    expect(api.patch).toHaveBeenCalledExactlyOnceWith("/admin/products/10", { is_active: true });
    expect(api.post).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
  });

  it("keeps deactivation as the existing DELETE endpoint", async () => {
    await deactivateAdminProduct(10);
    expect(api.delete).toHaveBeenCalledExactlyOnceWith("/admin/products/10");
  });

  it("surfaces the local price validation message", () => {
    expect(getApiValidationErrorMessage(new MoneyValidationError("Въведи цена."), "fallback"))
      .toBe("Въведи цена.");
  });

  it("continues to surface Laravel validation messages", () => {
    const error = {
      isAxiosError: true,
      response: { status: 422, data: { errors: { price_cents: ["Невалидна цена."] } } },
    };
    expect(getApiValidationErrorMessage(error, "fallback")).toBe("Невалидна цена.");
  });
});
