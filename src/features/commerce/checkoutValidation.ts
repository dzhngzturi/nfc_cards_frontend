import type { PaymentMethod } from "../../api/orders";

export type CheckoutContact = {
    name: string;
    email: string;
    phone: string;
    address: string;
};

const count = (value: string) => Array.from(value).length;
const validUnicode = (value: string) => !value.includes("\0") && !/[\uD800-\uDFFF]/u.test(value);

export function normalizeCheckoutPhone(value: string): string {
    return value.trim().replace(/[\s().-]/g, "");
}

export function validateCheckoutContact(input: CheckoutContact) {
    const contact = {
        name: input.name.trim(),
        email: input.email.trim(),
        phone: normalizeCheckoutPhone(input.phone),
        address: input.address.trim(),
    };

    // Server limits: StoreOrderRequest. Keep existing UI minimums.
    const errors = {
        name: !validUnicode(contact.name) || count(contact.name) < 2 || count(contact.name) > 255
            ? "Въведи име (2–255 символа)." : "",
        email: !validUnicode(contact.email) || count(contact.email) > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(contact.email)
            ? "Въведи валиден имейл (до 255 символа)." : "",
        phone: !validUnicode(input.phone) || !/^\+?\d{8,15}$/.test(contact.phone)
            ? "Въведи валиден телефон (8–15 цифри)." : "",
        address: !validUnicode(contact.address) || count(contact.address) < 6 || count(contact.address) > 500
            ? "Въведи адрес (6–500 символа)." : "",
    };

    return { contact, errors, valid: Object.values(errors).every((error) => !error) };
}

export function isPaymentMethod(value: unknown): value is PaymentMethod {
    return value === "cash_on_delivery" || value === "bank_transfer";
}
