import api from "./client";

export type ContactLead = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  source: string | null;
  created_at: string;
  card: { id: number; uid: string; label: string | null } | null;
};

export type LeadsResponse = {
  data: ContactLead[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function integer(value: unknown, minimum = 1): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
}
function nullableText(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}
function isLead(value: unknown): value is ContactLead {
  return record(value) && integer(value.id) &&
    typeof value.name === "string" && typeof value.phone === "string" &&
    nullableText(value.email) && nullableText(value.message) && nullableText(value.source) &&
    typeof value.created_at === "string" &&
    (value.card === null || (record(value.card) && integer(value.card.id) &&
      typeof value.card.uid === "string" && nullableText(value.card.label)));
}
export async function getContactLeads(page: number, search: string, signal?: AbortSignal): Promise<LeadsResponse> {
  if (!integer(page)) throw new Error("Невалиден номер на страница.");
  const term = search.trim();
  const { data } = await api.get<unknown>("/dashboard/leads", {
    params: { page, ...(term ? { search: term } : {}) },
    signal,
  });
  if (!record(data) || !Array.isArray(data.data) || !Array.from(data.data).every(isLead) ||
      new Set(data.data.map(lead => lead.id)).size !== data.data.length ||
      !integer(data.current_page) || !integer(data.last_page) || !integer(data.total, 0) || !integer(data.per_page)) {
    throw new Error("Невалиден отговор за получените контакти.");
  }
  return { data: data.data, current_page: data.current_page, last_page: data.last_page, total: data.total, per_page: data.per_page };
}
export async function deleteContactLead(id: number): Promise<void> {
  if (!integer(id)) throw new Error("Невалиден контакт.");
  const { data } = await api.delete<unknown>(`/dashboard/leads/${id}`);
  if (!record(data) || data.ok !== true) throw new Error("Няма потвърждение за изтрития контакт.");
}
