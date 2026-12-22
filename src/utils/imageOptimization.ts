export const IMAGE_OPTIMIZATION_CONFIG = {
    allowedMimeTypes: [
        "image/png",
        "image/jpeg",
        "image/webp",
    ] as readonly string[],

    maxOriginalBytes: 25 * 1024 * 1024,
    maxUploadBytes: 5 * 1024 * 1024,

    presets: {
        logo: {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },

        site: {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },

        category: {
            maxWidth: 1200,
            maxHeight: 1200,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },

        product: {
            maxWidth: 1600,
            maxHeight: 1600,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },

        avatar: {
            maxWidth: 512,
            maxHeight: 512,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },

        cover: {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.85,
            minQuality: 0.60,
            qualityStep: 0.05,
            resizeFactor: 0.85,
            minDimension: 320,
        },
    },
} as const;

export function validateImageFile(file: File): void {
    if (
        !IMAGE_OPTIMIZATION_CONFIG.allowedMimeTypes.includes(
            file.type,
        )
    ) {
        throw new Error(
            "Избери изображение във формат PNG, JPEG или WebP.",
        );
    }

    if (file.size === 0) {
        throw new Error("Избраният файл е празен.");
    }

    if (
        file.size > IMAGE_OPTIMIZATION_CONFIG.maxOriginalBytes
    ) {
        throw new Error(
            "Изображението не трябва да надвишава 25 MB.",
        );
    }
}

type ImagePreset =
    keyof typeof IMAGE_OPTIMIZATION_CONFIG.presets;

function encodeWebp(
    canvas: HTMLCanvasElement,
    quality: number,
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (result) => {
                if (!result || result.type !== "image/webp") {
                    reject(
                        new Error(
                            "Неуспешно конвертиране на изображението.",
                        ),
                    );
                    return;
                }

                resolve(result);
            },
            "image/webp",
            quality,
        );
    });
}

export async function optimizeImage(
    file: File,
    preset: ImagePreset = "logo",
): Promise<File> {
    validateImageFile(file);

    const settings =
        IMAGE_OPTIMIZATION_CONFIG.presets[preset];

    let bitmap: ImageBitmap;

    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error(
            "Изображението е повредено или не може да бъде прочетено.",
        );
    }

    let canvas: HTMLCanvasElement | undefined;

    try {
        canvas = document.createElement("canvas");

        const { width, height } = bitmap;

        if (width <= 0 || height <= 0) {
            throw new Error(
                "Невалидна резолюция на изображението.",
            );
        }

        const ratio = Math.min(
            1,
            settings.maxWidth / width,
            settings.maxHeight / height,
        );

        let targetWidth = Math.max(
            1,
            Math.round(width * ratio),
        );

        let targetHeight = Math.max(
            1,
            Math.round(height * ratio),
        );

        const filename =
            file.name.replace(/\.[^.]+$/, "") || "image";

        while (true) {
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            const context = canvas.getContext("2d", {
                alpha: true,
            });

            if (!context) {
                throw new Error(
                    "Браузърът не поддържа обработка на изображения.",
                );
            }

            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = "high";

            context.drawImage(
                bitmap,
                0,
                0,
                targetWidth,
                targetHeight,
            );

            let quality: number = settings.quality;

            while (true) {
                const blob = await encodeWebp(
                    canvas,
                    quality,
                );

                if (
                    blob.size <=
                    IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes
                ) {
                    return new File(
                        [blob],
                        `${filename}.webp`,
                        {
                            type: "image/webp",
                            lastModified: Date.now(),
                        },
                    );
                }

                if (quality <= settings.minQuality) {
                    break;
                }

                quality = Math.max(
                    settings.minQuality,
                    Number(
                        (quality - settings.qualityStep)
                            .toFixed(2),
                    ),
                );
            }

            const longestSide = Math.max(
                targetWidth,
                targetHeight,
            );

            if (longestSide <= settings.minDimension) {
                break;
            }

            const nextRatio = Math.max(
                settings.resizeFactor,
                settings.minDimension / longestSide,
            );

            targetWidth = Math.max(
                1,
                Math.round(targetWidth * nextRatio),
            );

            targetHeight = Math.max(
                1,
                Math.round(targetHeight * nextRatio),
            );
        }

        throw new Error(
            "Изображението е прекалено голямо дори след оптимизация.",
        );
    } finally {
        bitmap.close();

        if (canvas) {
            canvas.width = 0;
            canvas.height = 0;
        }
    }
}