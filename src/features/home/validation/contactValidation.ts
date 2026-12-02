export type ContactErrors = {
  name?: string;
  email?: string;
  phone?: string;
  businessType?: string;
  message?: string;
};

type ContactValues = {
  name: string;
  email: string;
  phone: string;
  businessType: string;
  message: string;
};

export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  if (!values.name) errors.name = "Моля, въведи име и фамилия.";
  if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Моля, въведи валиден имейл.";
  }
  if (!values.phone) errors.phone = "Моля, посочи телефон.";
  if (!values.businessType.trim()) errors.businessType = "Моля, избери вид бизнес.";
  if (!values.message) errors.message = "Моля, напиши съобщение.";
  return errors;
}
