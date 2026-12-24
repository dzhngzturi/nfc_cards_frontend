
import api from "./client";
import { parseAdminUsers } from "../features/collections/adminRows";
import { validateNewAccount } from "../utils/accountValidation";
import type { Role } from "../context/auth";

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string | null;
};

export async function getAdminUsers(signal?: AbortSignal): Promise<AdminUser[]> {
  const { data } = await api.get<unknown>("/admin/users", { signal });
  return parseAdminUsers(data);
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  password: string;
  role: Role;
}) {
  await api.post("/admin/users", { ...validateNewAccount(payload), role: payload.role });
}

export async function updateAdminUserStatus(
  id: number,
  is_active: boolean,
): Promise<void> {
  await api.patch(`/admin/users/${id}/status`, { is_active });
}

export async function deleteAdminUser(id: number) {
  await api.delete(`/admin/users/${id}`);
}
