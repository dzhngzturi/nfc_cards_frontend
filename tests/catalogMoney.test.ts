import { describe, expect, it } from "vitest";
import {
  MAX_MONEY_CENTS,
  MoneyValidationError,
  assertValidMoneyCents,
  centsToPriceInput,
  decimalToCents,
  isValidMoneyCents,
} from "../src/utils/money";
import {
  decimalToCents as legacyDecimalToCents,
  formatEURFromCents,
} from "../src/utils/formatPrice";

describe("catalog euro input", () => {
  it.each([
    ["0", 0],
    ["0,00", 0],
    ["0.00", 0],
    ["00.01", 1],
    ["00035,50", 3550],
    ["35", 3500],
    ["35.5", 3550],
    ["35,5", 3550],
    ["35.50", 3550],
    ["35,50", 3550],
    [" 35,50 ", 3550],
    ["0.29", 29],
    ["1.01", 101],
    ["19.99", 1999],
    ["10.07", 1007],
    ["42949672.95", MAX_MONEY_CENTS],
    ["42949672,95", MAX_MONEY_CENTS],
    ["42949672", 4_294_967_200],
  ])("converts %s to %d exactly", (input, expected) => {
    expect(decimalToCents(input)).toBe(expected);
  });

  it.each([
    "", " ", "\t\n", null, undefined, true, false, 35, ["35"], { price: "35" },
    "35.555", "35,555", "35.000", "1e3", "1E+3", "0e0",
    "-1", "-0", "-0.01", "+35",
    "0x10", "0b10", "NaN", "Infinity",
    ".", ",", ".5", ",5", "35.", "35,", "1.2.3", "1,2.3",
    "1 000", "1\u00a0000", "1,000", "1.000,00", "1_000", "35 €", "１２",
    "42949672.96", "42949673", "100000000", "9".repeat(400),
  ].map((value) => [value]))("rejects malformed or out-of-range input %#", (value) => {
    expect(() => decimalToCents(value)).toThrow(MoneyValidationError);
  });

  it("reports the exact maximum from A18", () => {
    expect(() => decimalToCents("42949672.96")).toThrow("42949672,95");
  });

  it("keeps the existing decimal helper import but uses the same strict parser", () => {
    expect(legacyDecimalToCents).toBe(decimalToCents);
    expect(() => legacyDecimalToCents("35.555")).toThrow(MoneyValidationError);
  });
});

describe("integer cents and editing", () => {
  it("matches OrderMoneyLimits::MAX_CENTS", () => {
    expect(MAX_MONEY_CENTS).toBe(4_294_967_295);
  });

  it.each([0, 1, 29, 100, 3550, MAX_MONEY_CENTS])("accepts integer cents: %d", (value) => {
    expect(isValidMoneyCents(value)).toBe(true);
    expect(() => assertValidMoneyCents(value)).not.toThrow();
  });

  it.each([
    undefined, null, "", "0", "3500", true, false, [3500], {}, -1,
    12.5, NaN, Infinity, -Infinity, MAX_MONEY_CENTS + 1, Number.MAX_SAFE_INTEGER,
  ].map((value) => [value]))("rejects invalid cents without coercion %#", (value) => {
    expect(isValidMoneyCents(value)).toBe(false);
    expect(() => assertValidMoneyCents(value)).toThrow(MoneyValidationError);
    expect(centsToPriceInput(value)).toBe("");
  });

  it.each([
    [0, "0.00"],
    [1, "0.01"],
    [29, "0.29"],
    [100, "1.00"],
    [3550, "35.50"],
    [MAX_MONEY_CENTS, "42949672.95"],
  ])("round-trips saved cents %d through the editor", (value, input) => {
    expect(centsToPriceInput(value)).toBe(input);
    expect(decimalToCents(centsToPriceInput(value))).toBe(value);
  });

  it("round-trips every fractional cent at several magnitude boundaries", () => {
    for (const euros of [0, 1, 35, 999, 1000000, 42949671, 42949672]) {
      for (let cent = 0; cent < 100; cent++) {
        const cents = euros * 100 + cent;
        if (cents <= MAX_MONEY_CENTS) {
          expect(decimalToCents(centsToPriceInput(cents))).toBe(cents);
        }
      }
    }
  });

  it("does not change existing storefront display format", () => {
    expect(formatEURFromCents(0)).toBe("0.00 €");
    expect(formatEURFromCents(3550)).toBe("35.50 €");
    expect(formatEURFromCents(MAX_MONEY_CENTS)).toBe("42949672.95 €");
  });
});
