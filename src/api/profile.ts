import api, { authSession } from "./client";
import { optimizeImage } from "../utils/imageOptimization";
import {
  parseProfile, parseSavedProfile, parseMediaMutation,
  type ProfileUpdate, type ProfileSnapshot, type ProfileMediaKind, type ProfileMediaMutation,
} from "../features/profile/profileState";

const PROFILE_TIMEOUT = 15_000;
const MEDIA_TIMEOUT = 30_000;

function assertProfileSession(ownerId: number, expectedToken?: string, signal?: AbortSignal): string {
  const snapshot = authSession.getSnapshot();
  const token = authSession.getToken();
  if (signal?.aborted || snapshot.status !== "authenticated" ||
    snapshot.user.id !== ownerId || !token || (expectedToken !== undefined && token !== expectedToken)) {
    throw new Error("Потребителската сесия е променена. Отвори профила отново.");
  }
  return token;
}

function requestConfig(token: string, signal: AbortSignal, timeout = PROFILE_TIMEOUT) {
  return { signal, timeout, headers: { Authorization: `Bearer ${token}` } };
}

export async function getProfile(ownerId: number, signal: AbortSignal): Promise<ProfileSnapshot> {
  const token = assertProfileSession(ownerId, undefined, signal);
  const { data } = await api.get<unknown>("/profile", requestConfig(token, signal));
  assertProfileSession(ownerId, token, signal);
  return parseProfile(data, ownerId);
}

export async function saveProfile(
  ownerId: number, profileId: number, payload: ProfileUpdate, signal: AbortSignal,
): Promise<ProfileSnapshot> {
  const token = assertProfileSession(ownerId, undefined, signal);
  const { data } = await api.put<unknown>("/profile", payload, requestConfig(token, signal));
  assertProfileSession(ownerId, token, signal);
  return parseSavedProfile(data, ownerId, profileId, payload);
}

export async function uploadProfileMedia(
  ownerId: number, profileId: number, kind: ProfileMediaKind, file: File,
  position: number, signal: AbortSignal,
): Promise<ProfileMediaMutation> {
  // Lock the authenticated session before asynchronous image processing.
  const token = assertProfileSession(ownerId, undefined, signal);
  if (!Number.isFinite(position) || position < 0 || position > 100) {
    throw new Error("Невалидна позиция на изображението.");
  }
  const optimized = await optimizeImage(file, kind);
  assertProfileSession(ownerId, token, signal);
  const form = new FormData();
  form.append(kind, optimized);
  form.append("position", String(position));
  const { data } = await api.post<unknown>(`/profile/${kind}`, form, requestConfig(token, signal, MEDIA_TIMEOUT));
  assertProfileSession(ownerId, token, signal);
  return parseMediaMutation(data, ownerId, profileId, kind, "upload");
}

export async function removeProfileMedia(
  ownerId: number, profileId: number, kind: ProfileMediaKind, signal: AbortSignal,
): Promise<ProfileMediaMutation> {
  const token = assertProfileSession(ownerId, undefined, signal);
  const { data } = await api.delete<unknown>(`/profile/${kind}`, requestConfig(token, signal));
  assertProfileSession(ownerId, token, signal);
  return parseMediaMutation(data, ownerId, profileId, kind, "remove");
}
