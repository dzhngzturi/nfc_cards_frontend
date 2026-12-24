import type { SectionInput, SectionType, SitePageKey, SiteSection } from "../../api/siteContent";

export class SiteEditorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SiteEditorError";
  }
}

export const SITE_PAGE_KEYS = ["home", "qr-digitalcard", "qr-menu", "google-reviews"] as const;
export const SITE_SECTION_TYPES = ["hero", "nfc_demo", "benefits", "solutions", "products", "steps", "clients", "faq", "contact", "text_image", "cards", "gallery", "video", "cta"] as const;

export function isSitePageKey(value: unknown): value is SitePageKey {
  return SITE_PAGE_KEYS.some(key => key === value);
}
export function isSiteSectionType(value: unknown): value is SectionType {
  return SITE_SECTION_TYPES.some(type => type === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function isPosition(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function isSectionKey(value: unknown): value is string {
  return typeof value === "string" && value.length <= 100 && /^[a-z][a-z0-9_-]*$/.test(value);
}
function isSectionTitle(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && Array.from(value.trim()).length <= 255;
}

function sectionRecord(value: unknown): Record<string, unknown> {
  // Laravel casts an empty JSON object/array to [].
  if (Array.isArray(value) && value.length === 0) return {};
  if (!isRecord(value)) throw new SiteEditorError("Сървърът върна невалидно съдържание на секция.");
  return structuredClone(value);
}

export function parseAdminSection(value: unknown, page: SitePageKey, trashed = false): SiteSection {
  if (!isRecord(value) || !isId(value.id) || value.page_key !== page ||
      !isSectionKey(value.key) || !isSectionTitle(value.title) ||
      !isSiteSectionType(value.type) || !isPosition(value.position) ||
      typeof value.is_active !== "boolean" ||
      (trashed ? typeof value.deleted_at !== "string" || !value.deleted_at : value.deleted_at != null)) {
    throw new SiteEditorError("Сървърът върна невалидна секция за избраната страница.");
  }
  return {
    id: value.id, page_key: page, key: value.key, title: value.title, type: value.type,
    position: value.position, is_active: value.is_active,
    content: sectionRecord(value.content), settings: value.settings == null ? {} : sectionRecord(value.settings),
    deleted_at: trashed ? String(value.deleted_at) : null,
  };
}

export function parseAdminSections(value: unknown, page: SitePageKey, trashed = false): SiteSection[] {
  if (!Array.isArray(value)) throw new SiteEditorError("Невалиден списък със секции.");
  const items = Array.from(value, item => parseAdminSection(item, page, trashed));
  if (new Set(items.map(item => item.id)).size !== items.length ||
      new Set(items.map(item => item.key)).size !== items.length) {
    throw new SiteEditorError("Списъкът съдържа дублирани секции.");
  }
  return items;
}

// Explicit write payload: never send id, deleted_at or backend timestamps.
export function sectionInput(section: SectionInput, page: SitePageKey): SectionInput {
  if (section.page_key !== page || !isSectionKey(section.key) ||
      !isSiteSectionType(section.type) || !isPosition(section.position) ||
      typeof section.is_active !== "boolean" ||
      !isRecord(section.content) || !isRecord(section.settings)) {
    throw new SiteEditorError("Невалидна чернова на секцията.");
  }
  return {
    page_key: page, key: section.key, title: section.title, type: section.type,
    position: section.position, is_active: section.is_active,
    content: structuredClone(section.content), settings: structuredClone(section.settings),
  };
}
export function sectionSavePayload(section: SectionInput, page: SitePageKey, creating: boolean): SectionInput {
  const payload = sectionInput(section, page);
  if (!isSectionTitle(payload.title)) throw new SiteEditorError("Въведи име на секцията до 255 символа.");
  if (creating && Object.keys(payload.content).length === 0) throw new SiteEditorError("Въведи съдържание на новата секция.");
  return { ...payload, title: payload.title.trim() };
}

function equalJson(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value: unknown, index: number) => equalJson(value, b[index]));
  if (!isRecord(a) || !isRecord(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.prototype.hasOwnProperty.call(b, key) && equalJson(a[key], b[key]));
}

export type SiteDraft = {
  token: symbol;
  selected: number | null;
  draft: SectionInput;
  baseline: SectionInput | null;
};

export function openSectionDraft(section: SiteSection, page: SitePageKey): SiteDraft {
  return { token: Symbol(), selected: section.id, draft: sectionInput(section, page), baseline: sectionInput(section, page) };
}
export function openNewDraft(section: SectionInput, page: SitePageKey): SiteDraft {
  return { token: Symbol(), selected: null, draft: sectionInput(section, page), baseline: null };
}
export function isDirtyDraft(session: SiteDraft | null): boolean {
  return !!session && (!session.baseline || !equalJson(session.draft, session.baseline));
}
export function updateSiteDraft(session: SiteDraft | null, token: symbol, update: (draft: SectionInput) => SectionInput): SiteDraft | null {
  if (!session || session.token !== token) return session;
  const draft = update(session.draft);
  // Section identity and position are controlled by the collection, never by editor callbacks.
  return { ...session, draft: { ...draft, page_key: session.draft.page_key, key: session.draft.key, position: session.draft.position } };
}
export function firstSection(items: readonly SiteSection[]): SiteSection | undefined {
  return items.find(item => item.key === "hero") ?? items[0];
}
export function nextSectionPosition(items: readonly SiteSection[]): number {
  return items.length ? Math.max(...items.map(item => item.position)) + 1 : 0;
}
export function moveSectionIds(items: readonly SiteSection[], index: number, delta: number): number[] | null {
  if (!Number.isInteger(index) || (delta !== 1 && delta !== -1) ||
      index < 0 || index >= items.length || index + delta < 0 || index + delta >= items.length) return null;
  const ids = items.map(item => item.id);
  assertSectionIds(ids);
  [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
  return ids;
}
export function assertSectionIds(ids: unknown): asserts ids is number[] {
  if (!Array.isArray(ids) || !ids.length || !Array.from(ids).every(isId) || new Set(ids).size !== ids.length) {
    throw new SiteEditorError("Изпрати всички секции точно веднъж.");
  }
}

// Reconcile refreshed server positions while preserving unsaved content. A
// create with an uncertain response can be recovered by its unique section key.
export function reconcileSiteDraft(session: SiteDraft | null, items: readonly SiteSection[], page: SitePageKey): SiteDraft | null {
  if (!session) {
    const first = firstSection(items);
    return first ? openSectionDraft(first, page) : null;
  }
  const match = items.find(item => session.selected === null ? item.key === session.draft.key : item.id === session.selected && item.key === session.draft.key);
  if (!match) {
    if (session.selected === null) return { ...session, draft: { ...session.draft, position: nextSectionPosition(items) } };
    if (isDirtyDraft(session)) return session;
    const first = firstSection(items);
    return first ? openSectionDraft(first, page) : null;
  }
  if (!isDirtyDraft(session)) return openSectionDraft(match, page);
  const baseline = sectionInput(match, page);
  const draft = { ...session.draft, position: baseline.position };
  const same = equalJson(draft, baseline);
  return same ? openSectionDraft(match, page) : { ...session, selected: match.id, baseline, draft };
}

export function applySectionVisibility(session: SiteDraft | null, section: SiteSection, page: SitePageKey): SiteDraft | null {
  if (!session || session.selected !== section.id) return session;
  return { ...session, baseline: sectionInput(section, page), draft: { ...session.draft, is_active: section.is_active, position: section.position } };
}

export function parseSiteUpload(value: unknown): string {
  if (!isRecord(value) || value.type !== "image" || value.mime !== "image/webp" ||
      typeof value.path !== "string" || !/^site-media\/images\/[a-zA-Z0-9_-]+\.webp$/.test(value.path) ||
      typeof value.url !== "string" || value.url !== "/storage/" + value.path) {
    throw new SiteEditorError("Сървърът не върна валидно WebP изображение за сайта.");
  }
  return value.url;
}
