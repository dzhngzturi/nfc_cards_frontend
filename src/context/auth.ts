import { createContext, useContext } from "react";
import type { User } from "./permissions";

export type { Role, User, AdminPermission } from "./permissions";
export {
  adminActions,
  canAccessAdminPath,
  getAdminPermissionLabel,
  hasPermission,
  isAdministrativeRole,
} from "./permissions";

type AuthContextType = {
    user: User | null;
    loading: boolean;
    sessionUnavailable: boolean;
    retrySession: () => Promise<void>;
    isAdmin: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
};

export const AuthContext =
    createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const ctx = useContext(AuthContext);

    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return ctx;
};