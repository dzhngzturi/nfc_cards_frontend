// src/components/Toast.tsx
import React, { useEffect } from "react";

type ToastProps = {
  type: "success" | "error";
  message: string;
  onClose: () => void;
};

const Toast: React.FC<ToastProps> = ({ type, message, onClose }) => {
  useEffect(() => {
    const id = setTimeout(onClose, 4000); // авто скриване след 4 сек
    return () => clearTimeout(id);
  }, [onClose]);

  const bg =
    type === "success"
      ? "bg-emerald-600 border-emerald-500"
      : "bg-rose-600 border-rose-500";

  const icon = type === "success" ? "✓" : "!";
  const label = type === "success" ? "Успех" : "Грешка";

  return (
    <div className="fixed inset-x-0 bottom-6 flex justify-center px-4 z-50">
      <div
        className={`max-w-md w-full text-sm text-white border shadow-lg rounded-2xl px-4 py-3 flex items-start gap-3 ${bg}`}
      >
        <div className="mt-[2px] text-base font-bold">{icon}</div>
        <div className="flex-1">
          <div className="font-semibold mb-0.5">{label}</div>
          <p className="opacity-90">{message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 text-white/70 hover:text-white text-lg leading-none"
          aria-label="Затвори съобщението"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default Toast;
