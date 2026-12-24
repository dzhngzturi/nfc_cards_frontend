import { socialSaveValue } from "./socialDraft";
import { safeWebUrl, emailAddress } from "../publicCard/links";

export const PROFILE_MODES = ["standard", "exchange", "connect", "jumplink"] as const;
export type ProfileMode = typeof PROFILE_MODES[number];
export type ProfileMediaKind = "avatar" | "cover";

export type ProfileDraft = {
  full_name: string;
  job_title: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bio: string | null;
  social_links: Record<string, string> | null;
  mode: ProfileMode;
  jumplink_url: string | null;
};

export type ProfileMedia = {
  avatar_url: string | null;
  avatar_position: number;
  cover_image_url: string | null;
  cover_position: number;
};

export type ProfileSnapshot = {
  id: number;
  ownerId: number;
  isPublic: boolean;
  draft: ProfileDraft;
  media: ProfileMedia;
};

export type ProfileEditorState = ProfileSnapshot & { baseline: ProfileDraft };
export type ProfileUpdate = Partial<ProfileDraft>;

export class ProfileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileValidationError";
  }
}

function invalidResponse(): never {
  throw new Error("Невалиден отговор за профила.");
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalidResponse();
  return value as Record<string, unknown>;
}

function positiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function identity(data: Record<string, unknown>, ownerId: number, profileId?: number): number {
  if (!positiveId(ownerId) || !positiveId(data.id) || data.user_id !== ownerId ||
      (profileId !== undefined && data.id !== profileId)) invalidResponse();
  return data.id;
}

function nullableString(value: unknown): string | null {
  // firstOrCreate may return a new model without the optional DB columns.
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") invalidResponse();
  return value;
}

function mediaPosition(value: unknown): number {
  if (value === undefined || value === null) return 50;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) invalidResponse();
  return value;
}

export function isProfileMode(value: unknown): value is ProfileMode {
  return PROFILE_MODES.some((mode) => mode === value);
}

function parseMode(value: unknown): ProfileMode {
  if (value === "direct") return "exchange";
  if (value === undefined || value === null) return "standard";
  if (!isProfileMode(value)) invalidResponse();
  return value;
}

function parseSocialLinks(value: unknown): Record<string, string> | null {
  if (value == null || (Array.isArray(value) && value.length === 0)) return null;
  const data = record(value);
  return Object.fromEntries(Object.entries(data).map(([key, link]) => {
    if (link !== null && typeof link !== "string") invalidResponse();
    return [key, link ?? ""];
  }));
}

export function parseProfile(value: unknown, ownerId: number, profileId?: number): ProfileSnapshot {
  const data = record(value);
  const id = identity(data, ownerId, profileId);
  if (typeof data.full_name !== "string" || typeof data.is_public !== "boolean") invalidResponse();
  const mode = parseMode(data.mode);
  return {
    id,
    ownerId,
    isPublic: data.is_public,
    draft: {
      full_name: data.full_name,
      job_title: nullableString(data.job_title),
      company: nullableString(data.company),
      phone: nullableString(data.phone),
      email: nullableString(data.email),
      website: nullableString(data.website),
      bio: nullableString(data.bio),
      social_links: parseSocialLinks(data.social_links),
      mode,
      jumplink_url: mode === "jumplink" ? nullableString(data.jumplink_url) : null,
    },
    media: {
      avatar_url: nullableString(data.avatar_url),
      avatar_position: mediaPosition(data.avatar_position),
      cover_image_url: nullableString(data.cover_image_url),
      cover_position: mediaPosition(data.cover_position),
    },
  };
}

export function createProfileEditor(snapshot: ProfileSnapshot): ProfileEditorState {
  return { ...snapshot, baseline: snapshot.draft };
}

export function profileNameLocked(state: ProfileEditorState): boolean {
  return state.baseline.full_name.trim().length > 0;
}

export function changeProfileField<K extends keyof ProfileDraft>(
  state: ProfileEditorState, field: K, value: ProfileDraft[K],
): ProfileEditorState {
  if (field === "full_name" && profileNameLocked(state)) return state;
  return { ...state, draft: { ...state.draft, [field]: value } };
}

export function changeProfileMode(state: ProfileEditorState, mode: ProfileMode): ProfileEditorState {
  if (!isProfileMode(mode)) return state;
  return {
    ...state,
    draft: { ...state.draft, mode, jumplink_url: mode === "jumplink" ? state.draft.jumplink_url : null },
  };
}

export function changeProfileSocial(state: ProfileEditorState, key: string, value: string): ProfileEditorState {
  return {
    ...state,
    draft: { ...state.draft, social_links: { ...state.draft.social_links, [key]: value } },
  };
}

const TEXT_LIMITS = {
  job_title: 255, company: 255, phone: 50, email: 255, website: 255, bio: null,
} as const;

const textFields = Object.keys(TEXT_LIMITS) as (keyof typeof TEXT_LIMITS)[];

function trimNullable(value: string | null): string | null {
  return value?.trim() || null;
}

function checkLength(value: string | null, max: number | null, name: string) {
  if (value !== null && max !== null && Array.from(value).length > max) {
    throw new ProfileValidationError(`Полето „${name}“ не може да надвишава ${max} символа.`);
  }
}

function validateHttpUrl(value: string | null, name: string) {
  if (!value) return;
  if (!safeWebUrl(value, false)) {
    throw new ProfileValidationError(`Въведи валиден http:// или https:// адрес за „${name}“.`);
  }
}

function equalSocial(a: ProfileDraft["social_links"], b: ProfileDraft["social_links"]): boolean {
  const x = a ?? {}, y = b ?? {};
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  return [...keys].every((key) => (x[key] ?? "") === (y[key] ?? ""));
}

// Only editable, changed fields. Never send identity, visibility, file paths,
// image positions, timestamps or the admin-provided locked name.
export function buildProfileUpdate(state: ProfileEditorState): ProfileUpdate {
  const { draft, baseline } = state;
  const payload: ProfileUpdate = {};
  if (!profileNameLocked(state) && draft.full_name !== baseline.full_name) {
    const name = draft.full_name.trim();
    if (!name) throw new ProfileValidationError("Въведи име.");
    checkLength(name, 255, "Име");
    payload.full_name = name;
  }
  for (const field of textFields) {
    const value = trimNullable(draft[field]);
    if (value === trimNullable(baseline[field])) continue;
    checkLength(value, TEXT_LIMITS[field], field);
    if (field === "email" && value && !emailAddress(value)) {
      throw new ProfileValidationError("Въведи валиден имейл адрес.");
    }
    if (field === "website") validateHttpUrl(value, "Уебсайт");
    payload[field] = value;
  }
  if (draft.mode !== baseline.mode || trimNullable(draft.jumplink_url) !== trimNullable(baseline.jumplink_url)) {
    if (!isProfileMode(draft.mode)) throw new ProfileValidationError("Невалиден режим на визитката.");
    const link = draft.mode === "jumplink" ? trimNullable(draft.jumplink_url) : null;
    checkLength(link, 255, "Jumplink");
    validateHttpUrl(link, "Jumplink");
    payload.mode = draft.mode;
    payload.jumplink_url = link;
  }
  if (!equalSocial(draft.social_links, baseline.social_links)) {
    const existing = baseline.social_links ?? {};
    const links = Object.entries(draft.social_links ?? {}).map(([key, value]) => {
      // Preserve unrelated legacy links exactly; convert only edited inputs.
      let converted: string;
      checkLength(value, 500, key);
      try {
        converted = value === existing[key] ? value : socialSaveValue(key, value);
      } catch {
        throw new ProfileValidationError(`Въведи валидна връзка за „${key}“.`);
      }
      checkLength(converted, 500, key);
      return [key, converted] as const;
    });
    payload.social_links = Object.fromEntries(links);
  }
  return payload;
}

export function parseSavedProfile(value: unknown, ownerId: number, profileId: number, payload: ProfileUpdate): ProfileSnapshot {
  const data = record(value);
  if (Object.keys(payload).some((key) => !Object.prototype.hasOwnProperty.call(data, key))) invalidResponse();
  return parseProfile(data, ownerId, profileId);
}

// Reconcile the actual response with the snapshot used for the request.
// Changes made after clicking Save remain editable and unsaved.
export function applySavedProfile(current: ProfileEditorState, submitted: ProfileDraft, saved: ProfileSnapshot): ProfileEditorState {
  if (current.id !== saved.id || current.ownerId !== saved.ownerId) return current;
  const draft: ProfileDraft = { ...saved.draft };
  for (const field of ["full_name", ...textFields] as const) {
    if (current.draft[field] !== submitted[field]) {
      // Once the server assigns a name the existing lock takes effect.
      if (field === "full_name" && saved.draft.full_name.trim()) continue;
      Object.assign(draft, { [field]: current.draft[field] });
    }
  }
  if (current.draft.mode !== submitted.mode || current.draft.jumplink_url !== submitted.jumplink_url) {
    draft.mode = current.draft.mode;
    draft.jumplink_url = current.draft.jumplink_url;
  }
  if (!equalSocial(current.draft.social_links, submitted.social_links)) {
    const now = current.draft.social_links ?? {};
    const sent = submitted.social_links ?? {};
    const result = { ...saved.draft.social_links };
    for (const key of new Set([...Object.keys(now), ...Object.keys(sent)])) {
      if ((now[key] ?? "") !== (sent[key] ?? "")) {
        if (Object.prototype.hasOwnProperty.call(now, key)) {
          Object.defineProperty(result, key, { value: now[key], enumerable: true, writable: true, configurable: true });
        } else {
          delete result[key];
        }
      }
    }
    draft.social_links = result;
  }
  return { ...current, isPublic: saved.isPublic, baseline: saved.draft, draft };
}

export type ProfileMediaMutation = {
  id: number;
  ownerId: number;
  kind: ProfileMediaKind;
  url: string | null;
  position: number;
};

export function parseMediaMutation(
  response: unknown, ownerId: number, profileId: number, kind: ProfileMediaKind, operation: "upload" | "remove",
): ProfileMediaMutation {
  const envelope = record(response);
  if (envelope.ok !== true) invalidResponse();
  const data = record(envelope.profile);
  const id = identity(data, ownerId, profileId);
  const pathField = kind === "avatar" ? "avatar_url" : "cover_image_url";
  const positionField = kind === "avatar" ? "avatar_position" : "cover_position";
  if (!Object.prototype.hasOwnProperty.call(data, pathField) ||
      !Object.prototype.hasOwnProperty.call(data, positionField)) invalidResponse();
  const url = nullableString(data[pathField]);
  if (typeof data[positionField] !== "number") invalidResponse();
  const position = mediaPosition(data[positionField]);
  const folder = kind === "avatar" ? "avatars" : "covers";
  const validUploadPath = typeof url === "string" &&
    url.startsWith(folder + "/") &&
    /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.webp$/.test(url.slice(folder.length + 1)) &&
    !/[\r\n]/.test(url);
  if (operation === "upload" ? !validUploadPath : url !== null || position !== 50) invalidResponse();
  return { id, ownerId, kind, url, position };
}

export function applyMediaMutation(state: ProfileEditorState, mutation: ProfileMediaMutation): ProfileEditorState {
  if (state.id !== mutation.id || state.ownerId !== mutation.ownerId) return state;
  const media: ProfileMedia = mutation.kind === "avatar"
    ? { ...state.media, avatar_url: mutation.url, avatar_position: mutation.position }
    : { ...state.media, cover_image_url: mutation.url, cover_position: mutation.position };
  return { ...state, media };
}
