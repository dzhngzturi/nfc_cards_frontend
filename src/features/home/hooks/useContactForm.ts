import { useState, type FormEvent } from "react";
import { sendPublicInquiry } from "../../../api/publicInquiries";
import { validateContact, type ContactErrors } from "../validation/contactValidation";

export type ContactToast = { type: "success" | "error"; message: string };

export function useContactForm() {
  const [businessType, setBusinessType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<ContactToast | null>(null);
  const [errors, setErrors] = useState<ContactErrors>({});

  const handleContactSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const message = String(data.get("message") || "").trim();
    const next = validateContact({ name, email, phone, businessType, message });
    if (Object.keys(next).length) {
      setErrors(next);
      setToast({ type: "error", message: "Попълни задължителните полета." });
      return;
    }
    setErrors({});
    setIsSubmitting(true);
    setToast(null);
    try {
      const res = await sendPublicInquiry({
        full_name: name, email, phone, business_type: businessType,
        message, source: "website",
      });
      if (!res?.ok) throw new Error(res?.message || "Грешка при изпращане");
      setToast({ type: "success", message: "Благодарим! Ще се свържем с теб скоро." });
      form.reset();
      setBusinessType("");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      setToast({
        type: "error",
        message: error?.response?.data?.message || error?.message || "Опитай отново.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { businessType, setBusinessType, isSubmitting, toast, setToast, errors, handleContactSubmit };
}
