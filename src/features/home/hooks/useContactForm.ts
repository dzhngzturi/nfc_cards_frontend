import { useState, type FormEvent } from "react";
import { sendPublicInquiry } from "../../../api/publicInquiries";
import { getApiValidationErrorMessage } from "../../../api/errors";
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
      if (!res.ok) {
        setToast({ type: "error", message: res.message });
        return;
      }
      setToast({ type: "success", message: "Благодарим! Ще се свържем с теб скоро." });
      form.reset();
      setBusinessType("");
    } catch (err: unknown) {
      setToast({
        type: "error",
        message: getApiValidationErrorMessage(err, "Не успяхме да изпратим запитването. Опитай отново."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { businessType, setBusinessType, isSubmitting, toast, setToast, errors, handleContactSubmit };
}
