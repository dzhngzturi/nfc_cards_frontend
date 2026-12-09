import api from "@/api/client";

export function resolveAssetUrl(path?: string | null): string {
    if (!path) return "";

    if (/^(https?:\/\/|blob:|data:|\/\/)/i.test(path)) {
        return path;
    }

    const base = String(api.defaults.baseURL || "")
        .replace(/\/api\/?$/, "")
        .replace(/\/$/, "");

    return base
        ? `${base}/${path.replace(/^\/+/, "")}`
        : path;
}