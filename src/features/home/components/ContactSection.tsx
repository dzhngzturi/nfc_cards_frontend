import React from "react";
import ContactSelect from "../../../components/ContactSelect";
import Toast from "../../../components/Toast";
import { useContactForm } from "../hooks/useContactForm";

export type ContactContent = {
  eyebrow?: string;
  heading?: string;
  heading_highlight?: string;
  heading_suffix?: string;
  description?: string;
  bullets?: string[];
  email?: string;
  form_heading?: string;
  name_label?: string;
  name_placeholder?: string;
  email_label?: string;
  email_placeholder?: string;
  phone_label?: string;
  phone_placeholder?: string;
  business_label?: string;
  business_placeholder?: string;
  message_label?: string;
  message_placeholder?: string;
  submit_text?: string;
  disclaimer?: string;
};

type Props = { content?: ContactContent | null };

const defaults: Required<ContactContent> = {
  eyebrow: "Запитване · Помощ с настройката · Индивидуална оферта",
  heading: "Имаш нужда от",
  heading_highlight: "QR / NFC визитка, ревю система",
  heading_suffix: "или QR меню?",
  description: "Остави ни имейл, телефон и кратко описание на бизнеса ти. Ще ти помогнем да избереш правилната комбинация и да я настроим вместо теб.",
  bullets: [
    "Подготовка и дизайн на QR / NFC визитки, ревю система или QR меню.",
    "Настройка на режимите на картите и целевите страници (Standard, Direct, Jumplink, Connect).",
    "Индивидуална оферта според броя локации, карти и продукти.",
  ],
  email: "info@nfcards.bg",
  form_heading: "Изпрати запитване",
  name_label: "Име и фамилия",
  name_placeholder: "Напр. Иван Петров",
  email_label: "Имейл",
  email_placeholder: "name@company.com",
  phone_label: "Телефон",
  phone_placeholder: "+359…",
  business_label: "Вид бизнес",
  business_placeholder: "Избери вид бизнес…",
  message_label: "Какво искаш да направим?",
  message_placeholder: "Кратко опиши дали ти трябва QR/NFC визитка, ревю система, QR меню или комбинация, и за колко локации/хора…",
  submit_text: "Изпрати запитване",
  disclaimer: "Изпращайки формата, се съгласяваш да се свържем с теб по имейл или телефон във връзка с услугите на NFC Cards.",
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100";

const ContactSection: React.FC<Props> = ({ content }) => {
  const c = { ...defaults, ...content };
  const bullets = Array.isArray(c.bullets) ? c.bullets : defaults.bullets;
  const { businessType, setBusinessType, isSubmitting, toast, setToast, errors, handleContactSubmit } = useContactForm();
  return (
    <>
      <section id="contact" className="scroll-mt-24 bg-[#f7f7f7] py-12 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid items-start gap-10 md:grid-cols-2">
            <div>
              <span className="inline-flex items-center rounded-full border border-sky-100 bg-white/80 px-3 py-1 text-[11px] font-semibold text-sky-700 shadow-sm">{c.eyebrow}</span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-4xl">
                {c.heading}{" "}
                <span className="block"><span className="bg-gradient-to-r from-neutral-900 to-neutral-500 bg-clip-text text-transparent">{c.heading_highlight}</span>{" "}{c.heading_suffix}</span>
              </h2>
              <p className="mt-4 max-w-xl text-sm text-slate-600 md:text-base">{c.description}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                {bullets.map((item, index) => <li key={index}>• {item}</li>)}
              </ul>
              {c.email && <p className="mt-4 text-xs text-slate-500">Или ни пиши директно на{" "}<a className="font-semibold text-emerald-600" href={`mailto:${c.email}`}>{c.email}</a></p>}
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute -inset-4 bg-gradient-to-br from-sky-200/40 via-white to-emerald-200/40 opacity-70 blur-2xl" />
              <div className="relative border border-neutral-200 bg-white p-6 shadow-sm md:p-9">
                <h3 className="mb-4 text-lg font-semibold text-slate-900">{c.form_heading}</h3>
                <form className="space-y-4" onSubmit={handleContactSubmit}>
                  <div className="space-y-1"><label htmlFor="contact-name" className="block text-xs font-medium text-slate-600">{c.name_label} <span className="text-rose-500">*</span></label><input id="contact-name" name="name" type="text" autoComplete="name" className={inputClass} placeholder={c.name_placeholder}/>{errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name}</p>}</div>
                  <div className="space-y-1"><label htmlFor="contact-email" className="block text-xs font-medium text-slate-600">{c.email_label} <span className="text-rose-500">*</span></label><input id="contact-email" name="email" type="email" autoComplete="email" className={inputClass} placeholder={c.email_placeholder}/>{errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email}</p>}</div>
                  <div className="space-y-1"><label htmlFor="contact-phone" className="block text-xs font-medium text-slate-600">{c.phone_label} <span className="text-rose-500">*</span></label><input id="contact-phone" name="phone" type="tel" autoComplete="tel" className={inputClass} placeholder={c.phone_placeholder}/>{errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone}</p>}</div>
                  <div className="space-y-1"><label id="business-type-label" className="block text-xs font-medium text-slate-600">{c.business_label} <span className="text-rose-500">*</span></label><ContactSelect value={businessType} onChange={setBusinessType} placeholder={c.business_placeholder}/>{errors.businessType && <p className="mt-1 text-xs text-rose-500">{errors.businessType}</p>}</div>
                  <div className="space-y-1"><label htmlFor="contact-message" className="text-xs font-medium text-slate-600">{c.message_label} <span className="text-rose-500">*</span></label><textarea id="contact-message" name="message" rows={4} className={`${inputClass} resize-none bg-slate-50/70 placeholder:text-slate-400`} placeholder={c.message_placeholder}/>{errors.message && <p className="mt-1 text-xs text-rose-500">{errors.message}</p>}</div>
                  <button type="submit" disabled={isSubmitting} className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-200 transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Изпращане..." : c.submit_text}</button>
                  <p className="mt-2 text-center text-[11px] text-slate-500">{c.disclaimer}</p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)}/>}
    </>
  );
};
export default ContactSection;
