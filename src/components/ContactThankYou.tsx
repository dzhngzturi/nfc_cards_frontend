import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";

interface ContactThankYouProps {
  open: boolean;
  onClose: () => void;
}

const ContactThankYou: React.FC<ContactThankYouProps> = ({ open, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-[#102317]/65 backdrop-blur-[5px] sm:items-center sm:px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-success-title"
            initial={{
              opacity: 0,
              y: 70,
              scale: 0.97,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 45,
              scale: 0.97,
            }}
            transition={{
              type: "spring",
              damping: 27,
              stiffness: 300,
            }}
            className="w-full max-w-[430px] rounded-t-[30px] border border-[#e2ebe3] bg-white px-7 pb-[max(24px,env(safe-area-inset-bottom))] pt-7 text-center shadow-[0_30px_100px_rgba(0,0,0,0.22)] sm:rounded-[30px] sm:px-9 sm:py-9"
            style={{
              fontFamily: '"Red Hat Text", sans-serif',
            }}
          >
            <div className="mx-auto mb-7 h-1.5 w-11 rounded-full bg-[#dce6dd] sm:hidden" />

            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                delay: 0.12,
                type: "spring",
                stiffness: 250,
                damping: 18,
              }}
              className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full bg-[#eaf5eb]"
            >
              <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-[#1d3928] text-white">
                <Check size={32} strokeWidth={2.5} />
              </div>
            </motion.div>

            <h2
              id="contact-success-title"
              className="mt-6 text-[25px] font-extrabold leading-tight tracking-tight text-[#17271d]"
            >
              Успешно изпратено!
            </h2>

            <p className="mx-auto mt-3 max-w-[320px] text-[14px] leading-7 text-[#6d7e70]">
              Вашите данни за контакт бяха изпратени успешно. Притежателят на
              визитката ще може да се свърже с вас.
            </p>

            <div className="mt-6 rounded-2xl border border-[#e3eee4] bg-[#f7faf6] px-4 py-4">
              <p className="text-[12px] leading-6 text-[#5d7763]">
                Благодарим ви, че споделихте вашите контакти!
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-7 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[17px] bg-[#1d3928] px-5 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(29,57,40,0.16)] transition hover:bg-[#30573d] active:scale-[0.99]"
            >
              Продължи
              <ArrowRight size={19} />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ContactThankYou;
