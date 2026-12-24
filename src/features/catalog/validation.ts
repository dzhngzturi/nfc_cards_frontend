// Mirror Laravel CatalogMedia and OrderedIds contracts; the server remains
// authoritative for URL syntax, database membership and permissions.
export class CatalogValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogValidationError";
  }
}

export const MAX_CATALOG_REFERENCE_LENGTH = 2048;
export function isCatalogId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
export function assertCatalogId(value: unknown): asserts value is number {
  if (!isCatalogId(value)) throw new CatalogValidationError("Невалиден идентификатор в каталога.");
}
export function parseProductRoute(id: string | undefined): number | null {
  if (id === undefined) return null;
  if (!/^[1-9]\d*$/.test(id)) throw new CatalogValidationError("Невалиден продукт.");
  const productId = Number(id);
  assertCatalogId(productId);
  return productId;
}

const hasAscii = (value: string, upper: number) =>
  Array.from(value).some(c => c.charCodeAt(0) <= upper || c.charCodeAt(0) === 127);

export function isSafeCatalogReference(value: unknown): value is string {
  if (typeof value !== "string" || !value || Array.from(value).length > MAX_CATALOG_REFERENCE_LENGTH ||
      hasAscii(value, 32) || value.includes("\\")) return false;

  let path: string;
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    const match = /^https?:\/\/([^/?#]+)([^?#]*)/i.exec(value);
    if (!match || match[1].includes("@")) return false;
    try {
      const url = new URL(value);
      if (!url.hostname || url.username || url.password) return false;
    } catch { return false; }
    // Preserve the original path: the URL constructor normalizes dot segments.
    path = match[2];
  } else {
    path = value.split(/[?#]/, 1)[0];
    if (!path || path === "/" || path.startsWith("//")) return false;
    if (path.split("/", 1)[0].includes(":")) return false;
  }

  for (let i = 0; i < 5; i++) {
    if (path.includes("\\") || path.startsWith("//") || hasAscii(path, 31) ||
        /(?:^|\/)\.{1,2}(?:\/|$)/.test(path)) return false;
    // PHP rawurldecode works on bytes and leaves malformed escapes intact.
    const decoded = path.replace(/%([a-f0-9]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
    if (decoded === path) return true;
    path = decoded;
  }
  return false;
}

export function assertCatalogReference(value: unknown): asserts value is string | null | undefined {
  if (value !== null && value !== undefined && !isSafeCatalogReference(value)) {
    throw new CatalogValidationError("Снимката трябва да е валиден HTTP(S) адрес или безопасен локален път (до 2048 символа).");
  }
}

export type CatalogImages = { front?: string | null; back?: string | null };
export function assertCatalogImages(value: unknown): asserts value is CatalogImages | null | undefined {
  if (value == null) return;
  if (typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => key !== "front" && key !== "back")) {
    throw new CatalogValidationError("Невалидни изображения на варианта.");
  }
  const images = value as CatalogImages;
  assertCatalogReference(images.front);
  assertCatalogReference(images.back);
}

export function buildVariantImages(front: string, back: string): CatalogImages | null {
  const images = { front: front.trim() || null, back: back.trim() || null };
  assertCatalogImages(images);
  return images.front || images.back ? images : null;
}

export function assertOrderedIds(ids: unknown): asserts ids is number[] {
  if (!Array.isArray(ids) || ids.length === 0 || !Array.from(ids).every(isCatalogId) ||
      new Set(ids).size !== ids.length) {
    throw new CatalogValidationError("Изпрати всички елементи от списъка точно веднъж.");
  }
}

export function moveCatalogItem<T extends { id: number }>(items: readonly T[], index: number, direction: -1 | 1): T[] | null {
  const next = index + direction;
  if (!Number.isInteger(index) || (direction !== -1 && direction !== 1) ||
      index < 0 || index >= items.length || next < 0 || next >= items.length) return null;
  assertOrderedIds(items.map(item => item.id));
  const result = [...items];
  [result[index], result[next]] = [result[next], result[index]];
  return result;
}

export function canReorderProducts(search: string, categoryId: string): boolean {
  return !search.trim() && !categoryId;
}

export function requiredCatalogText(value: string, label: string, maxLength: number): string {
  const text = value.trim();
  if (!text || Array.from(text).length > maxLength) {
    throw new CatalogValidationError(`Въведи ${label} (до ${maxLength} символа).`);
  }
  return text;
}

export function optionalCatalogSlug(value: string): string | undefined {
  const slug = value.trim();
  return slug ? requiredCatalogText(slug, "валиден slug", 255) : undefined;
}

export function parseCatalogUpload(data: unknown, purpose: "category" | "product"): string {
  if (!data || typeof data !== "object") throw new CatalogValidationError("Невалиден отговор при качване на снимка.");
  const { url, type, mime } = data as Record<string, unknown>;
  const directory = purpose === "category" ? "categories" : "products";
  if (type !== "image" || mime !== "image/webp" || !isSafeCatalogReference(url) ||
      !new RegExp(`^/?storage/${directory}/[^/?#]+\\.webp$`, "i").test(url)) {
    throw new CatalogValidationError("Сървърът не върна валидна WebP снимка от каталога.");
  }
  return url;
}
