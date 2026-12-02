import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth, canAccessAdminPath } from "../context/auth";
import {
  LayoutDashboard,
  UserRound,
  CreditCard,
  UsersRound,
  BarChart3,
  Inbox,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  PanelsTopLeft,
  ExternalLink,
  FolderTree,
  Package,
  ShoppingBag,
  Settings2,
  CalendarClock,
  Bell,
} from "lucide-react";
import AdminNotificationBell from "./admin/AdminNotificationBell";

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  end?: boolean;
};
const workspace: NavItem[] = [
  { to: "/dashboard", label: "Табло", icon: LayoutDashboard, end: true },
  { to: "/dashboard/profile", label: "Моят профил", icon: UserRound },
  { to: "/dashboard/cards", label: "Моите визитки", icon: CreditCard },
  { to: "/dashboard/leads", label: "Контакти", icon: Inbox },
];

const management: NavItem[] = [
  {
    to: "/dashboard/admin/site-content",
    label: "Начална страница",
    icon: PanelsTopLeft,
  },
  {
    to: "/dashboard/admin/categories",
    label: "Категории",
    icon: FolderTree,
  },
  {
    to: "/dashboard/admin/products",
    label: "Продукти",
    icon: Package,
  },
  {
    to: "/dashboard/admin/orders",
    label: "Поръчки",
    icon: ShoppingBag,
  },
  {
    to: "/dashboard/admin/payment-settings",
    label: "Настройки на плащанията",
    icon: Settings2,
  },
  {
    to: "/dashboard/admin/cards",
    label: "Всички визитки",
    icon: CreditCard,
  },
  {
    to: "/dashboard/admin/subscriptions",
    label: "Абонаменти",
    icon: CalendarClock,
  },
  {
    to: "/dashboard/admin/notifications",
    label: "Известия",
    icon: Bell,
  },
  {
    to: "/dashboard/admin/users",
    label: "Потребители",
    icon: UsersRound,
  },
  {
    to: "/dashboard/admin/analytics",
    label: "Анализи",
    icon: BarChart3,
  },
  {
    to: "/dashboard/admin/inquiries",
    label: "Запитвания",
    icon: Inbox,
  },
];

export default function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);
  const links = (items: NavItem[]) =>
    items.map(({ to, label, icon: Icon, end }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={close}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors ${isActive ? "bg-[#111] text-white" : "text-[#666] hover:bg-[#f4f4f2] hover:text-[#111]"}`
        }
      >
        <Icon size={18} strokeWidth={1.8} />
        <span>{label}</span>
      </NavLink>
    ));
  const allowedManagement = [
    ...management,
    { to: "/dashboard/admin/staff", label: "Служители", icon: ShieldCheck },
  ].filter((item) => canAccessAdminPath(user, item.to));
  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <NavLink
        to="/dashboard"
        onClick={close}
        className="mb-8 flex shrink-0 items-center gap-3"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#111] text-sm font-black text-white">
          NFC
        </span>
        <span>
          <strong className="block text-base tracking-tight">TURITECH</strong>
          <span className="block text-[10px] uppercase tracking-[.2em] text-[#999]">
            Workspace
          </span>
        </span>
      </NavLink>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-[#999]">
          Работно пространство
        </div>
        <nav aria-label="Работно пространство" className="space-y-1">
          {links(workspace)}
        </nav>
        {allowedManagement.length > 0 && (
          <>
            <div className="my-6 border-t border-[#e9e9e6]" />
            <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-[#999]">
              Администрация
            </div>
            <nav aria-label="Администрация" className="space-y-1">
              {links(allowedManagement)}
            </nav>
          </>
        )}
      </div>
      <div className="shrink-0 pt-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[#666] hover:bg-[#f4f4f2]"
        >
          Отвори сайта <ExternalLink size={15} />
        </a>
        <div className="mt-3 border-t border-[#e9e9e6] pt-4">
          <p className="truncate px-3 text-xs text-[#777]" title={user?.email}>
            {user?.email}
          </p>
          <button
            type="button"
            onClick={() => {
              close();
              logout();
            }}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-[#f4f4f2]"
          >
            <LogOut size={17} /> Изход
          </button>
        </div>
      </div>
    </div>
  );
  return (
    <div
      className="min-h-screen bg-[#f7f7f5] text-[#111]"
      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
    >
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#e9e9e6] bg-white p-5 lg:block">
        {sidebar}
      </aside>
      {open && (
        <>
          <button
            type="button"
            aria-label="Затвори менюто"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={close}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 overflow-hidden bg-white p-5 shadow-xl lg:hidden">
            <button
              type="button"
              aria-label="Затвори"
              onClick={close}
              className="absolute right-4 top-5"
            >
              <X size={22} />
            </button>
            {sidebar}
          </aside>
        </>
      )}
      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#e9e9e6] bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Отвори менюто"
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 hover:bg-[#f5f5f3] lg:hidden"
            >
              <Menu size={22} />
            </button>
            <span className="text-sm font-semibold">
              {isAdmin ? "Административен панел" : "Клиентски панел"}
            </span>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-3">
              {canAccessAdminPath(user, "/dashboard/admin/notifications") && (
                <AdminNotificationBell />
              )}

              <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f2] px-3 py-1.5 text-[11px] font-semibold text-[#555]">
                <ShieldCheck size={13} />{" "}
                {user?.role === "super_admin" ? "SUPER ADMIN" : "ADMIN"}
              </span>
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-8 sm:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
