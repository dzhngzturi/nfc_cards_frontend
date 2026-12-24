import { describe, expect, it } from "vitest";
import { validateCheckoutContact, isPaymentMethod } from "../src/features/commerce/checkoutValidation";

const valid = { name: "  Тест Клиент  ", email: "  customer@example.com ", phone: " +359 (88) 123-45-67 ", address: "  ул. Тест 10  " };

describe("checkout contact validation", () => {
    it("normalizes the exact submitted contact values", () => {
        expect(validateCheckoutContact(valid)).toEqual({
            valid: true,
            contact: { name: "Тест Клиент", email: "customer@example.com", phone: "+359881234567", address: "ул. Тест 10" },
            errors: { name: "", email: "", phone: "", address: "" },
        });
    });

    it.each(["", "a", "a".repeat(256), "a\0b", "a\ud800b"])("rejects invalid names %s", (name) => {
        expect(validateCheckoutContact({ ...valid, name }).errors.name).not.toBe("");
    });

    it.each(["", "test", "test@example", "@example.com", "a b@example.com", "a".repeat(246) + "@example.com", "a\0@example.com"])(
        "rejects invalid email %s", (email) => {
            expect(validateCheckoutContact({ ...valid, email }).errors.email).not.toBe("");
        },
    );

    it.each(["", "1234567", "1234567890123456", "abc12345678", "++359881234567", "359+881234567", "12345678/9", "12345678\0"])(
        "rejects invalid phone %s", (phone) => {
            expect(validateCheckoutContact({ ...valid, phone }).errors.phone).not.toBe("");
        },
    );

    it.each(["", "12345", "a".repeat(501), "test\0 address", "test\ud800 address"])("rejects invalid address %s", (address) => {
        expect(validateCheckoutContact({ ...valid, address }).errors.address).not.toBe("");
    });

    it("accepts exactly the Laravel character limits, including Unicode code points", () => {
        expect(validateCheckoutContact({
            ...valid, name: "😀".repeat(255), address: "😀".repeat(500),
            email: "a".repeat(243) + "@example.com",
        }).valid).toBe(true);
    });

    it.each(["12345678", "+123456789012345"])("accepts phone boundaries %s", (phone) => {
        expect(validateCheckoutContact({ ...valid, phone }).valid).toBe(true);
    });

    it.each(["cash_on_delivery", "bank_transfer"])("accepts supported payment %s", (method) => {
        expect(isPaymentMethod(method)).toBe(true);
    });

    it.each([null, undefined, "", "card", "paypal", 1, true])("rejects unsupported payment %s", (method) => {
        expect(isPaymentMethod(method)).toBe(false);
    });
});
