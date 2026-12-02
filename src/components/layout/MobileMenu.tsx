import { Link } from "react-router-dom";
import { X } from "lucide-react";
import {
  publicNavigation,
  publicProducts,
} from "../../config/publicNavigation";

type Props = { onClose: () => void };
export default function MobileMenu({ onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-white lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Мобилна навигация"
    >
      <div className="flex h-20 items-center justify-between border-b px-5">
        <Link
          to="/"
          onClick={onClose}
          className="text-xl font-black tracking-tight"
        >
          NFC Cards<span className="text-orange-500">.</span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Затвори менюто"
          className="rounded-full bg-neutral-100 p-3"
        >
          <X size={20} />
        </button>
      </div>
      <nav className="flex-1 overflow-auto px-6 py-5" aria-label="Мобилно меню">
        {publicNavigation.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            onClick={onClose}
            className="block border-b py-4 text-lg font-semibold"
          >
            {item.label}
          </Link>
        ))}
        <div className="pt-7 pb-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
          Нашите решения
        </div>
        {publicProducts.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            onClick={onClose}
            className="block py-3 text-base font-medium"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="grid gap-3 border-t p-5">
        <Link
          to="/login"
          onClick={onClose}
          className="rounded-full border border-neutral-900 py-3 text-center font-semibold"
        >
          Вход за клиенти
        </Link>
        <Link
          to="/#contact"
          onClick={onClose}
          className="rounded-full bg-neutral-950 py-3 text-center font-semibold text-white"
        >
          Поискай оферта
        </Link>
      </div>
    </div>
  );
}
