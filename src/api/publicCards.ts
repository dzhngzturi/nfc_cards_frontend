import api from "./client";
import { getResponseStatus } from "./httpErrors";
import { buildLeadPayload, parsePublicCard, publicCardPath, type PublicLead } from "../features/publicCard/state";

const anonymous = { Authorization: false } as const;

export async function getPublicCard(uid: string, signal?: AbortSignal) {
  const { data } = await api.get(publicCardPath(uid), { headers: anonymous, timeout: 15_000, signal });
  return parsePublicCard(data, uid);
}

export async function submitPublicLead(uid: string, lead: PublicLead, signal?: AbortSignal): Promise<void> {
  const { data } = await api.post(`${publicCardPath(uid)}/lead`, buildLeadPayload(lead), {
    headers: anonymous, timeout: 20_000, signal,
  });
  if (data?.ok !== true) throw new Error("Не е получено потвърждение за записан контакт.");
}

export function isUnavailableCard(error: unknown): boolean {
  const status = getResponseStatus(error);
  return status === 403 || status === 404 || status === 410;
}

export async function postCardEvent(uid: string, body: Record<string, unknown>): Promise<void> {
  await api.post(`${publicCardPath(uid)}/events`, body, { headers: anonymous, timeout: 5_000 });
}
