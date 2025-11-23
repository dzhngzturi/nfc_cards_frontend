import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) =>
    location.pathname.startsWith(path)
      ? "text-sky-600 border-b-2 border-sky-500"
      : "text-slate-500 hover:text-sky-600";

  return (
      <div className="min-h-screen dashboard-bg">
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-md">
              QR
            </div>
            <span className="font-semibold tracking-tight">
              NFC Cards Dashboard
            </span>
          </div>
          <div className="flex items-center gap-6">
            <nav className="flex gap-4 text-sm">
              <Link to="/dashboard/profile" className={isActive("/dashboard/profile")}>
                Profile
              </Link>
              <Link to="/dashboard/cards" className={isActive("/dashboard/cards")}>
                Cards
              </Link>
            </nav>
            {user && (
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  {user.email}
                </span>
                <button
                  onClick={logout}
                  className="text-xs px-3 py-1 rounded-full border border-slate-200 hover:bg-slate-100"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
