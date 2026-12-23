import React, { type JSX } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth, canAccessAdminPath } from "../context/auth";

type Props = {
  children: JSX.Element;
  requireAdmin?: boolean;
  requireSuperAdmin?: boolean;
};

const ProtectedRoute: React.FC<Props> = ({
  children,
  requireAdmin = false,
  requireSuperAdmin = false,
}) => {
  const { user, loading, isAdmin, sessionUnavailable, retrySession, logout } =
    useAuth();

  const { pathname } = useLocation();

  if (loading || sessionUnavailable) {
    return (
      <div
        className="flex min-h-screen w-full items-center justify-center bg-[#f7f7f5] px-4 text-[#111111]"
        style={{ fontFamily: '"Red Hat Text", sans-serif' }}
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#111111] text-xl font-black tracking-[-0.08em] text-white shadow-sm">
            NFC
          </div>

          <div className="text-center">
            <h1 className="text-lg font-bold tracking-tight">NFC Cards</h1>
            <p className="mt-1 text-xs font-medium uppercase tracking-[0.18em] text-[#888888]">
              Workspace
            </p>
          </div>

          {sessionUnavailable ? (
            <div className="flex max-w-sm flex-col items-center gap-3 text-center">
              <p className="text-sm text-[#666666]" role="alert">
                Временно не можем да проверим сесията. Провери връзката си и
                опитай отново.
              </p>
              <button
                type="button"
                className="rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white"
                onClick={() => void retrySession()}
              >
                Опитай отново
              </button>
              <button
                type="button"
                className="text-sm text-[#666666]"
                onClick={() => void logout()}
              >
                Изход
              </button>
            </div>
          ) : (
            <>
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#e5e5e2] border-t-[#111111]" />
              <p className="text-xs text-[#777777]">Зареждане на профила...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (
    (requireAdmin && (!isAdmin || !canAccessAdminPath(user, pathname))) ||
    (requireSuperAdmin && user.role !== "super_admin")
  ) {
    return <Navigate to="/dashboard/profile" replace />;
  }

  // Never reuse dashboard state when a different account signs in.
  return <React.Fragment key={user.id}>{children}</React.Fragment>;
};

export default ProtectedRoute;
