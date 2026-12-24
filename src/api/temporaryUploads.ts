import api from "./client";
import { isSafeCatalogReference } from "../features/catalog/validation";
import type { UploadedLogo } from "../features/commerce/temporaryUploads";

export async function postTemporaryLogo(
    optimizedFile: File,
): Promise<UploadedLogo> {
    const form = new FormData();
    form.append("file", optimizedFile);

    const { data } = await api.post<UploadedLogo>(
        "/public/product-logo-upload",
        form,
    );

    if (
        !isSafeCatalogReference(data?.url) ||
        typeof data?.path !== "string" ||
        !/^uploads\/tmp\/[a-zA-Z0-9_-]+\.webp$/.test(data.path) ||
        typeof data.upload_token !== "string" ||
        !/^[a-f0-9]{64}$/.test(data.upload_token) ||
        typeof data.expires_at !== "string" ||
        !Number.isFinite(Date.parse(data.expires_at)) ||
        Date.parse(data.expires_at) <= Date.now()
    ) {
        throw new Error(
            "Сървърът не върна валидни данни за каченото лого.",
        );
    }

    return data;
}
