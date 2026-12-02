import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, ArrowUpRight } from "lucide-react";
import {
  publicNavigation,
  publicProducts,
} from "../../config/publicNavigation";
import MobileMenu from "./MobileMenu";

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const location = useLocation();

  const [previousPathname, setPreviousPathname] = useState(location.pathname);

  if (previousPathname !== location.pathname) {
    setPreviousPathname(location.pathname);
    setMobileOpen(false);
    setProductsOpen(false);
  }
  useEffect(() => {
    if (!mobileOpen) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [mobileOpen]);
  return (
    <>
      <div className="bg-neutral-950 px-5 py-2 text-center text-[11px] font-semibold tracking-wide text-white sm:text-xs">
        Дигитални решения за модерния бизнес{" "}
        <Link to="/#contact" className="ml-2 underline underline-offset-4">
          Научи повече
        </Link>
      </div>
      <header className="sticky top-0 z-50 border-b border-neutral-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between gap-6 px-5 lg:h-[88px] lg:px-8">
          <Link
            to="/"
            aria-label="NFC Cards — начало"
            className="flex shrink-0 items-center gap-3"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 text-lg font-black text-white">
              N
            </span>
            <span className="text-xl font-black tracking-tight">
              NFC Cards<span className="text-orange-500">.</span>
            </span>
          </Link>
          <nav
            className="hidden items-center gap-7 lg:flex"
            aria-label="Основна навигация"
          >
            {publicNavigation.slice(0, 2).map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === "/"}
                className={({ isActive }) =>
                  `text-sm font-semibold transition-colors ${isActive ? "text-black" : "text-neutral-500 hover:text-black"}`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div
              className="relative"
              onMouseEnter={() => setProductsOpen(true)}
              onMouseLeave={() => setProductsOpen(false)}
            >
              <button
                type="button"
                aria-expanded={productsOpen}
                aria-haspopup="true"
                onClick={() => setProductsOpen((v) => !v)}
                className="flex items-center gap-1.5 py-7 text-sm font-semibold text-neutral-600 hover:text-black"
              >
                Продукти{" "}
                <ChevronDown
                  size={15}
                  className={productsOpen ? "rotate-180" : ""}
                />
              </button>
              {productsOpen && (
                <div className="absolute left-1/2 top-full w-80 -translate-x-1/2 rounded-2xl border border-neutral-100 bg-white p-3 shadow-2xl">
                  {publicProducts.map((p) => (
                    <Link
                      key={p.href}
                      to={p.href}
                      onClick={() => setProductsOpen(false)}
                      className="block rounded-xl px-4 py-3 hover:bg-neutral-50"
                    >
                      <span className="block text-sm font-bold">{p.label}</span>
                      <span className="mt-1 block text-xs text-neutral-500">
                        {p.description}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {publicNavigation.slice(2).map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className="text-sm font-semibold text-neutral-500 hover:text-black"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="px-3 py-3 text-sm font-bold hover:text-orange-600"
            >
              Вход
            </Link>
            <Link
              to="/#contact"
              className="flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              Поискай оферта <ArrowUpRight size={16} />
            </Link>
          </div>
          <button
            type="button"
            className="rounded-full border border-neutral-200 p-3 lg:hidden"
            aria-label="Отвори менюто"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={22} />
          </button>
        </div>
      </header>
      {mobileOpen && <MobileMenu onClose={() => setMobileOpen(false)} />}
    </>
  );
}
