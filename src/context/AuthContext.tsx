import React, { useEffect, useSyncExternalStore } from "react";
import { authSession } from "../api/client";
import { SESSION_TOKEN_KEY } from "./session";
import { AuthContext, isAdministrativeRole } from "./auth";

export const AuthProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const session = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot);

  useEffect(() => {
    const refresh = () => { void authSession.refresh(); };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === SESSION_TOKEN_KEY || event.key === null) refresh();
    };
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    window.addEventListener("storage", storageChanged);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    refresh();

    return () => {
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  return (
    <AuthContext.Provider value={{
      user: session.user,
      loading: session.status === "checking",
      sessionUnavailable: session.status === "unavailable",
      retrySession: authSession.refresh,
      isAdmin: isAdministrativeRole(session.user?.role),
      login: authSession.login,
      logout: authSession.logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
