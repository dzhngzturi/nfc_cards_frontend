import type { SectionType, SitePageKey } from "../../api/siteContent";
import { isSiteSectionType } from "../siteEditor/state";

export type CmsContent = Record<string, unknown>;
export type PublicSiteSection = {
  key: string;
  title: string;
  type: SectionType;
  position: number;
  content: CmsContent;
  settings: CmsContent;
};

export type PublicSiteState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; sections: PublicSiteSection[] };

function isRecord(value: unknown): value is CmsContent {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidResponse(): never {
  throw new Error("Сървърът върна невалидно публично съдържание.");
}

function readRecord(value: unknown): CmsContent {
  if (Array.isArray(value) && value.length === 0) return {};
  if (!isRecord(value)) return invalidResponse();
  return value;
}

function safeReference(value: string, media: boolean): boolean {
  if (!value || value !== value.trim() || /[<>"\\]/.test(value) ||
      Array.from(value).some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return false;
  if (value.startsWith("//")) return false;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return !!url.hostname && !url.username && !url.password;
    } catch {
      return false;
    }
  }
  if (!media && /^(mailto:|tel:)/i.test(value)) return value.length > value.indexOf(":") + 1;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.includes(":")) return false;
  // Local links and asset paths, not protocol-relative or executable URLs.
  return media ? !value.startsWith("#") && !value.startsWith("?") : true;
}

const MEDIA_FIELDS = new Set(["image", "image_url", "video", "video_url", "src", "poster", "logo"]);
const LINK_FIELDS = new Set(["href", "button_url", "secondary_button_url", "secondary_href", "primary_href"]);
const TEXT_LIST_FIELDS = new Set(["badges", "bullets", "features", "points"]);
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Only safely shaped values reach the built-in templates. Malformed scalar
 * fields are omitted so the existing field defaults can apply. Explicit empty
 * lists remain empty. Never replace a missing section with a default section. */
function sanitizeFields(source: CmsContent): CmsContent {
  const result: CmsContent = {};
  for (const [key, value] of Object.entries(source)) {
    if (UNSAFE_KEYS.has(key)) continue;
    if (TEXT_LIST_FIELDS.has(key)) {
      if (Array.isArray(value)) result[key] = value.filter((item): item is string => typeof item === "string");
    } else if (typeof value === "string") {
      if (MEDIA_FIELDS.has(key) || LINK_FIELDS.has(key)) {
        if (safeReference(value, MEDIA_FIELDS.has(key))) result[key] = value;
      } else if (key === "email") {
        if (value === "" || /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value)) result[key] = value;
      } else if (key === "icon") {
        if (!UNSAFE_KEYS.has(value) && !Object.hasOwn(Object.prototype, value)) result[key] = value;
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

function readItems(value: unknown, required: readonly string[] = []): CmsContent[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map(sanitizeFields).filter(item =>
    required.every(key => typeof item[key] === "string"),
  );
}

const REQUIRED_ITEMS: Readonly<Record<string, readonly string[]>> = {
  clients: ["name", "subtitle"],
  solutions: [],
  benefits: [],
  steps: ["title", "desc"],
  faq: ["id", "question", "answer"],
  qr_card_benefits: ["title", "text"],
  qr_card_steps: ["n", "t", "d"],
  qr_card_examples: ["title", "subtitle", "image"],
  qr_card_faq: ["q", "a"],
  qr_menu_benefits: ["title", "text"],
  qr_menu_steps: ["t", "d"],
  qr_menu_cta: ["title", "text"],
  review_benefits: ["title", "text"],
  review_steps: ["n", "title", "text"],
};

export function sanitizePublicContent(key: string, source: CmsContent): CmsContent {
  const result = sanitizeFields(source);
  if (Object.hasOwn(source, "items")) {
    if (key === "highlights") {
      result.items = Array.isArray(source.items)
        ? source.items.filter((item): item is string => typeof item === "string")
        : [];
    } else if (key === "solutions") {
      // The fixed solution cards treat this list as positional patches.
      result.items = Array.isArray(source.items)
        ? Array.from(source.items, item => isRecord(item) ? sanitizeFields(item) : {})
        : [];
    } else {
      result.items = readItems(source.items, Object.hasOwn(REQUIRED_ITEMS, key) ? REQUIRED_ITEMS[key] : []);
    }
  }
  if (key === "featured_products" && Object.hasOwn(source, "products")) {
    result.products = readItems(source.products, ["title", "href"])
      .map(item => ({
        ...item,
        eyebrow: cmsText(item, "eyebrow", ""),
        description: cmsText(item, "description", ""),
        image: cmsText(item, "image", ""),
        features: Array.isArray(item.features) ? item.features : [],
      }));
  }
  if (key === "steps" && isRecord(source.visual)) result.visual = sanitizeFields(source.visual);
  if (key === "home_catalog") {
    const limit = source.limit;
    if (typeof limit === "number" && Number.isFinite(limit)) result.limit = limit;
    if (Array.isArray(source.variant_ids)) {
      const ids = source.variant_ids.flatMap(id => {
        if (typeof id !== "number" && (typeof id !== "string" || !/^\d+$/.test(id))) return [];
        const number = Number(id);
        return Number.isSafeInteger(number) && number > 0 ? [number] : [];
      });
      result.variant_ids = [...new Set(ids)];
    }
  }
  if (key === "qr_menu_demo") {
    if (Object.hasOwn(source, "dishes")) result.dishes = readItems(source.dishes);
    if (Object.hasOwn(source, "features")) result.features = readItems(source.features);
  }
  if (key === "qr_menu_admin" && Object.hasOwn(source, "screens")) {
    result.screens = readItems(source.screens, ["image"]);
  }
  return result;
}

/** Public responses intentionally omit the admin-only id/page/active fields. */
export function parsePublicSections(value: unknown, page: SitePageKey): PublicSiteSection[] {
  if (!Array.isArray(value)) return invalidResponse();
  const keys = new Set<string>();
  const result: PublicSiteSection[] = [];
  for (const entry of value) {
    if (!isRecord(entry) ||
        typeof entry.key !== "string" || !/^[a-z][a-z0-9_-]{0,99}$/.test(entry.key) ||
        typeof entry.title !== "string" || !entry.title.trim() ||
        !isSiteSectionType(entry.type) ||
        typeof entry.position !== "number" || !Number.isSafeInteger(entry.position) || entry.position < 0 ||
        (entry.page_key !== undefined && entry.page_key !== page) ||
        (entry.is_active !== undefined && typeof entry.is_active !== "boolean") ||
        (entry.deleted_at != null && typeof entry.deleted_at !== "string") ||
        keys.has(entry.key)) return invalidResponse();
    keys.add(entry.key);
    if (entry.is_active === false || entry.deleted_at != null) continue;
    result.push({
      key: entry.key, title: entry.title, type: entry.type, position: entry.position,
      content: sanitizePublicContent(entry.key, readRecord(entry.content)),
      settings: entry.settings == null ? {} : readRecord(entry.settings),
    });
  }
  // ES stable sort preserves the API's id tie-breaker.
  return result.sort((a, b) => a.position - b.position);
}

export function contentFor(sections: readonly PublicSiteSection[], key: string): CmsContent {
  return sections.find(section => section.key === key)?.content ?? {};
}

export function hasPublicSection(sections: readonly PublicSiteSection[], key: string): boolean {
  return sections.some(section => section.key === key);
}

export function supportedSections<T>(
  sections: readonly PublicSiteSection[],
  registry: Readonly<Record<string, T>>,
): PublicSiteSection[] {
  return sections.filter(section => Object.hasOwn(registry, section.key));
}

export function cmsText(content: CmsContent, key: string, fallback: string): string {
  const value = content[key];
  return typeof value === "string" ? value : fallback;
}
