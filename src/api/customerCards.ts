import api from "./client";

export type CustomerCard = {
  id: number;
  uid: string;
  label: string | null;
  status: "active" | "inactive";
  created_at?: string | null;
  profile?: { full_name: string; job_title: string | null } | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isCard(value: unknown): value is CustomerCard {
  return isRecord(value) && typeof value.id === "number" && Number.isSafeInteger(value.id) && value.id > 0 &&
    typeof value.uid === "string" && value.uid.trim().length > 0 &&
    (value.label === null || typeof value.label === "string") &&
    (value.status === "active" || value.status === "inactive") &&
    (value.created_at == null || typeof value.created_at === "string") &&
    (value.profile == null || (isRecord(value.profile) && typeof value.profile.full_name === "string" &&
      (value.profile.job_title === null || typeof value.profile.job_title === "string")));
}
export async function getCustomerCards(signal?: AbortSignal): Promise<CustomerCard[]> {
  const { data } = await api.get<unknown>("/cards", { signal });
  if (!Array.isArray(data) || !Array.from(data).every(isCard) ||
      new Set(data.map(card => card.id)).size !== data.length) {
    throw new Error("Невалиден отговор за визитките.");
  }
  return data;
}
