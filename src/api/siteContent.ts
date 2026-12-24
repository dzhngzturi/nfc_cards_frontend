import api from "./client";
import { IMAGE_OPTIMIZATION_CONFIG, optimizeImage } from "../utils/imageOptimization";
import {
  assertSectionIds, isSitePageKey, parseAdminSection, parseAdminSections,
  parseSiteUpload, sectionSavePayload, SiteEditorError,
} from "../features/siteEditor/state";

export type SectionType =
  | "hero"
  | "nfc_demo"
  | "benefits"
  | "solutions"
  | "products"
  | "steps"
  | "clients"
  | "faq"
  | "contact"
  | "text_image"
  | "cards"
  | "gallery"
  | "video"
  | "cta";

export type SitePageKey =
  | "home"
  | "qr-digitalcard"
  | "qr-menu"
  | "google-reviews";

export type SiteSection = {
  id: number;
  page_key?: SitePageKey;
  key: string;
  title: string;
  type: SectionType;
  position: number;
  is_active: boolean;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  deleted_at?: string | null;
};

export type SectionInput = Omit<SiteSection, "id" | "deleted_at">;

const sectionUrl = (pageKey: SitePageKey = "home") => {
  if (!isSitePageKey(pageKey)) throw new SiteEditorError("Невалидна CMS страница.");
  return { params: { page_key: pageKey } };
};
function assertSectionId(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new SiteEditorError("Невалиден идентификатор на секция.");
}

export async function getPublicSections(
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  const { data } = await api.get<SiteSection[]>(
    "/public/site-sections",
    sectionUrl(pageKey),
  );
  return data;
}

export async function getAdminSections(
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  const { data } = await api.get<unknown>(
    "/admin/site/sections",
    sectionUrl(pageKey),
  );
  return parseAdminSections(data, pageKey);
}

export async function saveSection(
  payload: SectionInput,
  id?: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  const config = sectionUrl(pageKey);
  if (id !== undefined) assertSectionId(id);
  const body = sectionSavePayload(payload, pageKey, id === undefined);
  const { data } = id === undefined
    ? await api.post<unknown>("/admin/site/sections", body, config)
    : await api.put<unknown>(`/admin/site/sections/${id}`, body, config);
  const result = parseAdminSection(data, pageKey);
  if ((id !== undefined && result.id !== id) || result.key !== body.key) {
    throw new SiteEditorError("Сървърът върна друга секция след запис.");
  }
  return result;
}

export async function setSectionVisibility(
  id: number, is_active: boolean, pageKey: SitePageKey,
): Promise<SiteSection> {
  assertSectionId(id);
  if (typeof is_active !== "boolean") throw new SiteEditorError("Невалидна видимост на секцията.");
  const { data } = await api.put<unknown>(`/admin/site/sections/${id}`, { is_active }, sectionUrl(pageKey));
  const result = parseAdminSection(data, pageKey);
  if (result.id !== id || result.is_active !== is_active) throw new SiteEditorError("Невалиден отговор за видимостта.");
  return result;
}

export async function deleteSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<void> {
  assertSectionId(id);
  await api.delete(`/admin/site/sections/${id}`, sectionUrl(pageKey));
}

export async function duplicateSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  assertSectionId(id);
  const { data } = await api.post<unknown>(
    `/admin/site/sections/${id}/duplicate`, {}, sectionUrl(pageKey),
  );
  const copy = parseAdminSection(data, pageKey);
  if (copy.id === id || copy.is_active) throw new SiteEditorError("Невалидно копие на секция.");
  return copy;
}

export async function reorderSections(
  ids: number[],
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  assertSectionIds(ids);
  const { data } = await api.post<unknown>(
    "/admin/site/sections/reorder", { ids }, sectionUrl(pageKey),
  );
  const items = parseAdminSections(data, pageKey);
  if (items.length !== ids.length || items.some((item, index) => item.id !== ids[index])) {
    throw new SiteEditorError("Сървърът върна различен ред на секциите.");
  }
  return items;
}

export async function getTrashedSections(
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  const { data } = await api.get<unknown>(
    "/admin/site/sections/trashed", sectionUrl(pageKey),
  );
  return parseAdminSections(data, pageKey, true);
}

export async function restoreSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  assertSectionId(id);
  const { data } = await api.post<unknown>(
    `/admin/site/sections/${id}/restore`, {}, sectionUrl(pageKey),
  );
  const result = parseAdminSection(data, pageKey);
  if (result.id !== id) throw new SiteEditorError("Сървърът върна друга възстановена секция.");
  return result;
}

export async function uploadSiteImage(
  file: File,
): Promise<string> {
  const optimizedFile = await optimizeImage(file, "site");
  if (optimizedFile.type !== "image/webp" || optimizedFile.size <= 0 ||
      optimizedFile.size > IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes) {
    throw new SiteEditorError("Изображението трябва да е WebP с размер до 5 MB.");
  }

  const formData = new FormData();

  formData.append("file", optimizedFile);
  formData.append("purpose", "site");

  const { data } = await api.post<unknown>("/admin/site/media", formData);

  return parseSiteUpload(data);
}
