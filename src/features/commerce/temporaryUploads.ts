import type { ProductCustomization } from "./types";

export type UploadedLogo = {
    url: string;
    path: string;
    upload_token: string;
    expires_at: string;
};

export type TemporaryUploadStatus =
    | "none"
    | "valid"
    | "invalid"
    | "expired";

export function getTemporaryUploadStatus(
    customization: ProductCustomization,
    now: number = Date.now(),
): TemporaryUploadStatus {
    if (customization.type === "none") {
        return "none";
    }

    const logo =
        customization.type === "nfc_card"
            ? {
                url: customization.data.back_logo_url,
                path: customization.data.back_logo_path,
                token: customization.data.back_logo_upload_token,
                expiresAt: customization.data.back_logo_expires_at,
            }
            : {
                url: customization.data.logo_url,
                path: customization.data.logo_path,
                token: customization.data.logo_upload_token,
                expiresAt: customization.data.logo_expires_at,
            };

    if (
        !logo.url &&
        !logo.path &&
        !logo.token &&
        !logo.expiresAt
    ) {
        return "none";
    }

    if (
        !logo.url ||
        !logo.path ||
        !/^uploads\/tmp\/[a-zA-Z0-9_-]+\.webp$/.test(logo.path) ||
        !logo.token ||
        !/^[a-f0-9]{64}$/.test(logo.token) ||
        !logo.expiresAt
    ) {
        return "invalid";
    }

    const expiresAt = Date.parse(logo.expiresAt);

    if (!Number.isFinite(expiresAt)) {
        return "invalid";
    }

    if (expiresAt <= now) {
        return "expired";
    }

    return "valid";
}

export function hasTemporaryUploadIssue(
    customization: ProductCustomization,
    now: number = Date.now(),
): boolean {
    const status = getTemporaryUploadStatus(customization, now);

    return status === "invalid" || status === "expired";
}

export function getTemporaryUploadError(
    customization: ProductCustomization,
    now: number = Date.now(),
): string | null {
    const status = getTemporaryUploadStatus(customization, now);

    if (status === "expired") {
        return "Валидността на логото е изтекла. Качи го отново.";
    }

    if (status === "invalid") {
        return "Логото вече не е валидно. Качи го отново.";
    }

    return null;
}