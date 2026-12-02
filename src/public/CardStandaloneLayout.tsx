// src/public/CardStandaloneLayout.tsx
import { Link, Outlet } from "react-router-dom";
import { ArrowUpRight, CreditCard, QrCode, Star } from "lucide-react";

export default function CardStandaloneLayout() {
  return (
    <div className="min-h-screen bg-[#f4f5f0]">
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-[#e4eae3] bg-white text-[#18251c]">
        <div className="mx-auto max-w-[520px] px-6 py-8 sm:px-9">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#748578]">
              Създадено с
            </p>
            <Link
              to="/"
              className="mt-1 inline-flex items-center gap-1.5 text-xl font-extrabold tracking-tight hover:text-[#32724a]"
            >
              NFC Cards <ArrowUpRight size={16} />
            </Link>
            <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-[#748078]">
              Искаш и ти дигитална визитка или модерно решение за бизнеса си?
            </p>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <Link
              to="/products/qr-digitalcard"
              className="flex flex-col items-center gap-2 rounded-xl border border-[#e6ece6] bg-[#f8faf7] px-2 py-3 text-center text-[11px] font-semibold transition hover:border-[#9fc5a8] hover:bg-[#edf6ed]"
            >
              <CreditCard size={20} className="text-[#326d49]" />
              Визитки
            </Link>
            <Link
              to="/products/qr-menu"
              className="flex flex-col items-center gap-2 rounded-xl border border-[#e6ece6] bg-[#f8faf7] px-2 py-3 text-center text-[11px] font-semibold transition hover:border-[#9fc5a8] hover:bg-[#edf6ed]"
            >
              <QrCode size={20} className="text-[#326d49]" />
              QR меню
            </Link>
            <Link
              to="/products/qr-review"
              className="flex flex-col items-center gap-2 rounded-xl border border-[#e6ece6] bg-[#f8faf7] px-2 py-3 text-center text-[11px] font-semibold transition hover:border-[#9fc5a8] hover:bg-[#edf6ed]"
            >
              <Star size={20} className="text-[#326d49]" />
              Ревюта
            </Link>
          </div>
          <Link
            to="/"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b3526] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2c513b]"
          >
            Разгледай нашия сайт <ArrowUpRight size={17} />
          </Link>
        </div>
      </footer>
    </div>
  );
}
