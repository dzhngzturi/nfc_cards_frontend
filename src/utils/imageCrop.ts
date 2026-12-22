import type { Area } from "react-easy-crop";

import {
    IMAGE_OPTIMIZATION_CONFIG,
} from "./imageOptimization";

export type ImageCropVariant = "avatar" | "cover";

export async function cropImage(
    file: File,
    area: Area,
    variant: ImageCropVariant,
): Promise<File> {
    if (
        !Number.isFinite(area.x) ||
        !Number.isFinite(area.y) ||
        !Number.isFinite(area.width) ||
        !Number.isFinite(area.height) ||
        area.x < 0 ||
        area.y < 0 ||
        area.width <= 0 ||
        area.height <= 0
    ) {
        throw new Error(
            "Невалидна област за изрязване.",
        );
    }

    const settings =
        IMAGE_OPTIMIZATION_CONFIG.presets[variant];

    const bitmap = await createImageBitmap(file);

    let canvas: HTMLCanvasElement | undefined;

    try {
        canvas = document.createElement("canvas");

        const ratio = Math.min(
            1,
            settings.maxWidth / area.width,
            settings.maxHeight / area.height,
        );

        canvas.width = Math.max(
            1,
            Math.round(area.width * ratio),
        );

        canvas.height = Math.max(
            1,
            Math.round(area.height * ratio),
        );

        const context = canvas.getContext("2d", {
            alpha: true,
        });

        if (!context) {
            throw new Error(
                "Неуспешна обработка на изображението.",
            );
        }

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";

        context.drawImage(
            bitmap,
            area.x,
            area.y,
            area.width,
            area.height,
            0,
            0,
            canvas.width,
            canvas.height,
        );

        const blob = await new Promise<Blob>(
            (resolve, reject) => {
                canvas!.toBlob((result) => {
                    if (
                        !result ||
                        result.type !== "image/png"
                    ) {
                        reject(
                            new Error(
                                "Неуспешно изрязване на снимката.",
                            ),
                        );

                        return;
                    }

                    resolve(result);
                }, "image/png");
            },
        );

        const filename =
            file.name.replace(/\.[^.]+$/, "") || "image";

        return new File(
            [blob],
            `${filename}.png`,
            {
                type: "image/png",
                lastModified: Date.now(),
            },
        );
    } finally {
        bitmap.close();

        if (canvas) {
            canvas.width = 0;
            canvas.height = 0;
        }
    }
}