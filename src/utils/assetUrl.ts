import api from "@/api/client";

/** Resolve media for display only; never persist the resolved URL. */
export function resolveAssetUrl(path?: string | null): string {
  const value = path?.trim();
  if (!value) return "";

  if (/^(https?:\/\/|blob:|data:|\/\/)/i.test(value)) {
    return value;
  }

  const clean = value.replace(/^\/+/, "");
  const storagePath = /^(avatars|covers)\//.test(clean)
    ? `storage/${clean}`
    : clean;

  if (!storagePath.startsWith("storage/")) return value;

  const base = String(api.defaults.baseURL || "")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  return `${base}/${storagePath}`;
}
