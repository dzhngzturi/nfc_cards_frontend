import api from "./client";
import { validateAccountDetails, validateNewAccount } from "../utils/accountValidation";

export type Staff = {
  id: number;
  name: string;
  email: string;
  permissions: string[] | null;
  is_active: boolean;
};

const BASE_PATH = "/admin/staff";
type StaffDetails = { name: string; email: string };
type CreateStaffInput = StaffDetails & { password: string; permissions: string[] };
type StaffList = { staff: Staff[]; available_permissions: string[] };

export async function getAdminStaff(): Promise<StaffList> {
  const { data } = await api.get<StaffList>(BASE_PATH);
  return data;
}
export async function createAdminStaff(input: CreateStaffInput): Promise<void> {
  await api.post(BASE_PATH, { ...validateNewAccount(input), permissions: input.permissions });
}
export async function updateAdminStaff(id: number, input: StaffDetails): Promise<void> {
  await api.patch(`${BASE_PATH}/${id}`, validateAccountDetails(input));
}
export async function updateAdminStaffPermissions(id: number, permissions: string[]): Promise<void> {
  await api.patch(`${BASE_PATH}/${id}/permissions`, { permissions });
}
export async function updateAdminStaffStatus(id: number, is_active: boolean): Promise<void> {
  await api.patch(`${BASE_PATH}/${id}/status`, { is_active });
}
export async function deleteAdminStaff(id: number): Promise<void> {
  await api.delete(`${BASE_PATH}/${id}`);
}
