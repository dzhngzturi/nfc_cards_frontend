import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  UserRound,
  Phone,
  Mail,
  MessageSquare,
  Send,
  ArrowRight,
} from "lucide-react";

interface LeaveContactModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    phone: string;
    email: string;
    message: string;
    consent: boolean;
  }) => Promise<void>;
}

const inputClass =
  "w-full min-h-[52px] rounded-2xl border border-[#dce8de] bg-[#f8faf7] px-4 text-[14px] text-[#17271d] placeholder:text-[#9ba99e] outline-none transition focus:border-[#5c9970] focus:bg-white focus:ring-4 focus:ring-[#5c9970]/10 disabled:opacity-60";

const LeaveContactModal: React.FC<LeaveContactModalProps> = ({
  open,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [consent, setConsent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const nameRef = React.useRef<HTMLInputElement | null>(null);
  const phoneRef = React.useRef<HTMLInputElement | null>(null);
  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const messageRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => {
      nameRef.current?.focus({ preventScroll: true });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [open]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (submitting) return;

    if (!name.trim()) {
      setError("Моля, въведете вашето име.");
      return;
    }

    if (phone.replace(/\D/g, "").length < 7) {
      setError("Моля, въведете валиден телефонен номер.");
      return;
    }

    if (!consent) {
      setError("Необходимо е съгласие за обработка на личните данни.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        message: message.trim(),
        consent,
      });

      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
      setConsent(false);
      setError(null);

      // PublicCardPage управлява затварянето и thank-you екрана.
    } catch (err: unknown) {
      const message =
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : "Не успяхме да изпратим данните. Опитайте отново.";

      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit =
    name.trim().length > 0 &&
    phone.replace(/\D/g, "").length >= 7 &&
    consent &&
    !submitting;

  const focusNext = (
    e: React.KeyboardEvent<HTMLInputElement>,
    next: React.RefObject<HTMLInputElement | null>,
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      next.current?.focus();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="presentation"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#102317]/65 px-0 backdrop-blur-[5px] sm:items-center sm:px-4 sm:py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              onClose();
            }
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exchange-modal-title"
            initial={{ opacity: 0, y: 65, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 45, scale: 0.98 }}
            transition={{
              type: "spring",
              damping: 28,
              stiffness: 300,
            }}
            className="flex max-h-[94dvh] w-full max-w-[490px] flex-col overflow-hidden rounded-t-[30px] border border-[#e2ebe3] bg-white shadow-[0_30px_100px_rgba(0,0,0,0.22)] sm:max-h-[90dvh] sm:rounded-[30px]"
            style={{ fontFamily: '"Red Hat Text", sans-serif' }}
          >
            <div className="shrink-0 border-b border-[#edf1eb] px-6 pb-5 pt-4 sm:px-8 sm:pt-7">
              <div className="mx-auto mb-5 h-1.5 w-11 rounded-full bg-[#dce6dd] sm:hidden" />

              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf4eb] text-[#2d6945]">
                  <UserRound size={23} strokeWidth={1.8} />
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  aria-label="Затвори"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5ede5] text-[#526656] transition hover:bg-[#f2f7f2] disabled:opacity-50"
                >
                  <X size={19} />
                </button>
              </div>

              <h2
                id="exchange-modal-title"
                className="mt-4 text-[25px] font-extrabold leading-tight tracking-tight text-[#17271d]"
              >
                Размени контакти
              </h2>

              <p className="mt-2 text-[13px] leading-6 text-[#6d7e70]">
                Оставете вашите данни, за да може притежателят на визитката да
                се свърже с вас.
              </p>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 sm:px-8">
              <form
                id="exchange-contact-form"
                onSubmit={submit}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="exchange-name"
                    className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[#294532]"
                  >
                    <UserRound size={16} />
                    Име и фамилия
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="exchange-name"
                    ref={nameRef}
                    className={inputClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Вашето име"
                    disabled={submitting}
                    autoComplete="name"
                    enterKeyHint="next"
                    onKeyDown={(e) => focusNext(e, phoneRef)}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="exchange-phone"
                    className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[#294532]"
                  >
                    <Phone size={16} />
                    Телефон
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="exchange-phone"
                    ref={phoneRef}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className={inputClass}
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/[^\d+()\s.-]/g, ""))
                    }
                    placeholder="+359 88 123 4567"
                    disabled={submitting}
                    enterKeyHint="next"
                    onKeyDown={(e) => focusNext(e, emailRef)}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="exchange-email"
                    className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[#294532]"
                  >
                    <Mail size={16} />
                    Имейл
                    <span className="text-[11px] font-normal text-[#91a094]">
                      По желание
                    </span>
                  </label>

                  <input
                    id="exchange-email"
                    ref={emailRef}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className={inputClass}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    disabled={submitting}
                    enterKeyHint="next"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        messageRef.current?.focus();
                      }
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="exchange-message"
                    className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[#294532]"
                  >
                    <MessageSquare size={16} />
                    Съобщение
                    <span className="text-[11px] font-normal text-[#91a094]">
                      По желание
                    </span>
                  </label>

                  <textarea
                    id="exchange-message"
                    ref={messageRef}
                    className={`${inputClass} min-h-[90px] resize-y py-3.5`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Кратко съобщение..."
                    disabled={submitting}
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#e4ede4] bg-[#f8faf7] p-4">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    disabled={submitting}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1d3928]"
                  />
                  <span className="text-[11px] leading-[1.7] text-[#697b6d]">
                    Съгласен/на съм предоставените лични данни да бъдат
                    използвани за осъществяване на контакт с мен.
                  </span>
                </label>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700"
                  >
                    {error}
                  </p>
                )}
              </form>
            </div>

            <div className="shrink-0 border-t border-[#edf1eb] bg-white px-6 py-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-8">
              <button
                type="submit"
                form="exchange-contact-form"
                disabled={!canSubmit}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[17px] bg-[#1d3928] px-5 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(29,57,40,0.16)] transition hover:bg-[#30573d] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Send size={18} />
                    Изпращане...
                  </>
                ) : (
                  <>
                    Изпрати контактите
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[11px] text-[#98a79b]">
                Данните се изпращат само след вашето съгласие.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LeaveContactModal;
