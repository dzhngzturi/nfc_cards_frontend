import { Link, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Header from "../components/layout/Header";
import { publicProducts } from "../config/publicNavigation";
import "../styles/public-theme.css";

export default function PublicLayout() {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scrollToTarget = () => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (tries++ < 15) {
        timer = setTimeout(scrollToTarget, 80);
      }
    };
    timer = setTimeout(scrollToTarget, 50);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [location.pathname, location.hash, location.key]);
  return (
    <div className="nfc-public flex min-h-screen flex-col overflow-x-hidden bg-white text-neutral-950">
      <Header />
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
      <footer className="mt-0 bg-[#101010] text-white">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-8 px-5 py-10 sm:grid-cols-2 sm:gap-10 sm:px-6 md:grid-cols-3 lg:gap-12 lg:px-8 lg:py-16">
          <div className="max-w-sm">
            <div className="diji-heading text-[23px] font-black tracking-tight">
              NFC Cards
            </div>
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-neutral-400 sm:text-sm">
              Дигитални решения, които правят бизнеса ти по-достъпен за всеки
              клиент.
            </p>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-white sm:mb-4">
              Разгледай
            </h3>
            <nav
              aria-label="Полезни връзки"
              className="flex flex-col items-start gap-2.5 text-[13px] text-neutral-400 sm:gap-3 sm:text-sm"
            >
              <Link
                to="/#how-it-works"
                className="transition-colors hover:text-white"
              >
                Как работи
              </Link>
              <Link to="/#faq" className="transition-colors hover:text-white">
                Често задавани въпроси
              </Link>
              <Link
                to="/#contact"
                className="transition-colors hover:text-white"
              >
                Контакт
              </Link>
            </nav>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-white sm:mb-4">
              Нашите решения
            </h3>
            <nav
              aria-label="Нашите продукти"
              className="flex flex-col items-start gap-2.5 text-[13px] text-neutral-400 sm:gap-3 sm:text-sm"
            >
              {publicProducts.map((p) => (
                <Link
                  key={p.href}
                  to={p.href}
                  className="transition-colors hover:text-white"
                >
                  {p.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <div className="border-t border-neutral-800">
          <div className="mx-auto max-w-[1320px] px-5 py-5 text-center text-xs leading-5 text-neutral-500 sm:px-6 sm:text-left lg:px-8">
            © {new Date().getFullYear()} NFC Cards. Всички права запазени.
          </div>
        </div>
      </footer>
    </div>
  );
}
