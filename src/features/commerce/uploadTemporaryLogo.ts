import api from "@/api/client";
import { optimizeImage } from "@/utils/imageOptimization";
import type { UploadedLogo } from "./temporaryUploads";

export async function uploadTemporaryLogo(
    file: File,
): Promise<UploadedLogo> {
    const optimizedFile = await optimizeImage(file, "logo");

    const form = new FormData();
    form.append("file", optimizedFile);

    const { data } = await api.post<UploadedLogo>(
        "/public/product-logo-upload",
        form,
    );

    if (
        !data?.url ||
        !data?.path ||
        !/^uploads\/tmp\/[a-zA-Z0-9_-]+\.webp$/.test(data.path) ||
        !/^[a-f0-9]{64}$/.test(data.upload_token) ||
        !Number.isFinite(Date.parse(data.expires_at)) ||
        Date.parse(data.expires_at) <= Date.now()
    ) {
        throw new Error(
            "Сървърът не върна валидни данни за каченото лого.",
        );
    }

    return data;
}