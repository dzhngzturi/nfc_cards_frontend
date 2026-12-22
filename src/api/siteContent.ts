import api from "./client";
import { optimizeImage } from "@/utils/imageOptimization";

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

const sectionUrl = (pageKey: SitePageKey = "home") => ({
  params: { page_key: pageKey },
});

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
  const { data } = await api.get<SiteSection[]>(
    "/admin/site/sections",
    sectionUrl(pageKey),
  );
  return data;
}

export async function saveSection(
  payload: SectionInput,
  id?: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  const config = sectionUrl(pageKey);
  const { data } = id
    ? await api.put<SiteSection>(`/admin/site/sections/${id}`, payload, config)
    : await api.post<SiteSection>("/admin/site/sections", payload, config);
  return data;
}

export async function deleteSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<void> {
  await api.delete(`/admin/site/sections/${id}`, sectionUrl(pageKey));
}

export async function duplicateSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  const { data } = await api.post<SiteSection>(
    `/admin/site/sections/${id}/duplicate`,
    {},
    sectionUrl(pageKey),
  );
  return data;
}

export async function reorderSections(
  ids: number[],
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  const { data } = await api.post<SiteSection[]>(
    "/admin/site/sections/reorder",
    { ids },
    sectionUrl(pageKey),
  );
  return data;
}

export async function getTrashedSections(
  pageKey: SitePageKey = "home",
): Promise<SiteSection[]> {
  const { data } = await api.get<SiteSection[]>(
    "/admin/site/sections/trashed",
    sectionUrl(pageKey),
  );
  return data;
}

export async function restoreSection(
  id: number,
  pageKey: SitePageKey = "home",
): Promise<SiteSection> {
  const { data } = await api.post<SiteSection>(
    `/admin/site/sections/${id}/restore`,
    {},
    sectionUrl(pageKey),
  );
  return data;
}

export async function uploadSiteImage(
  file: File,
): Promise<string> {
  const optimizedFile = await optimizeImage(file, "site");

  const formData = new FormData();

  formData.append("file", optimizedFile);
  formData.append("purpose", "site");

  const { data } = await api.post<{
    url: string;
    path: string;
  }>("/admin/site/media", formData);

  return data.url;
}
