import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    IMAGE_OPTIMIZATION_CONFIG,
    validateImageFile,
    optimizeImage,
} from "../src/utils/imageOptimization";

function createFile(
    type = "image/png",
    size = 100,
    name = "logo.png",
): File {
    return new File(
        [new Uint8Array(size)],
        name,
        { type },
    );
}

describe("validateImageFile", () => {
    it.each([
        "image/png",
        "image/jpeg",
        "image/webp",
    ])("accepts %s", (type) => {
        expect(() =>
            validateImageFile(createFile(type)),
        ).not.toThrow();
    });

    it.each([
        "image/gif",
        "image/svg+xml",
        "application/pdf",
    ])("rejects %s", (type) => {
        expect(() =>
            validateImageFile(createFile(type)),
        ).toThrow();
    });

    it("rejects empty files", () => {
        expect(() =>
            validateImageFile(createFile("image/png", 0)),
        ).toThrow("Избраният файл е празен.");
    });

    it("accepts original files larger than 5 MB", () => {
        expect(() =>
            validateImageFile(
                createFile("image/png", 10 * 1024 * 1024),
            ),
        ).not.toThrow();
    });

    it("accepts exactly 25 MB", () => {
        expect(() =>
            validateImageFile(
                createFile(
                    "image/png",
                    IMAGE_OPTIMIZATION_CONFIG.maxOriginalBytes,
                ),
            ),
        ).not.toThrow();
    });

    it("rejects files larger than 25 MB", () => {
        expect(() =>
            validateImageFile(
                createFile(
                    "image/png",
                    IMAGE_OPTIMIZATION_CONFIG.maxOriginalBytes + 1,
                ),
            ),
        ).toThrow("25 MB");
    });
});

describe("optimizeImage", () => {
    const bitmap = {
        width: 6000,
        height: 4000,
        close: vi.fn(),
    };

    const context = {
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        drawImage: vi.fn(),
    };

    const canvas = {
        width: 0,
        height: 0,
        getContext: vi.fn(),
        toBlob: vi.fn(),
    };

    const decodeImage = vi.fn();

    beforeEach(() => {
        vi.resetAllMocks();

        bitmap.width = 6000;
        bitmap.height = 4000;

        canvas.width = 0;
        canvas.height = 0;

        context.imageSmoothingEnabled = false;
        context.imageSmoothingQuality = "low";

        decodeImage.mockResolvedValue(bitmap);

        canvas.getContext.mockReturnValue(context);

        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => {
                callback(
                    new Blob(
                        [new Uint8Array(100)],
                        { type: "image/webp" },
                    ),
                );
            },
        );

        vi.stubGlobal("createImageBitmap", decodeImage);

        vi.stubGlobal("document", {
            createElement: vi.fn(() => canvas),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("resizes landscape images proportionally", async () => {
        await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            1920,
            1280,
        );
    });

    it("resizes portrait images proportionally", async () => {
        bitmap.width = 4000;
        bitmap.height = 6000;

        await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            1280,
            1920,
        );
    });

    it("resizes square images", async () => {
        bitmap.width = 4000;
        bitmap.height = 4000;

        await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            1920,
            1920,
        );
    });

    it("does not upscale small images", async () => {
        bitmap.width = 500;
        bitmap.height = 300;

        await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            500,
            300,
        );
    });
    it.each([
        ["avatar", 512, 341],
        ["cover", 1920, 1280],
        ["category", 1200, 800],
        ["product", 1600, 1067],
        ["site", 1920, 1280],
    ] as const)(
        "resizes landscape images using %s preset",
        async (preset, width, height) => {
            const result = await optimizeImage(
                createFile(),
                preset,
            );

            expect(context.drawImage)
                .toHaveBeenCalledExactlyOnceWith(
                    bitmap,
                    0,
                    0,
                    width,
                    height,
                );

            expect(result.type).toBe("image/webp");

            expect(result.size).toBeLessThanOrEqual(
                IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
            );

            expect(bitmap.close).toHaveBeenCalledOnce();
        },
    );

    it.each([
        ["avatar", 341, 512],
        ["cover", 1280, 1920],
        ["category", 800, 1200],
        ["product", 1067, 1600],
        ["site", 1280, 1920],
    ] as const)(
        "resizes portrait images using %s preset",
        async (preset, width, height) => {
            bitmap.width = 4000;
            bitmap.height = 6000;

            await optimizeImage(
                createFile(),
                preset,
            );

            expect(context.drawImage)
                .toHaveBeenCalledExactlyOnceWith(
                    bitmap,
                    0,
                    0,
                    width,
                    height,
                );
        },
    );

    it.each([
        "avatar",
        "cover",
        "category",
        "product",
        "site",
    ] as const)(
        "does not upscale small images using %s preset",
        async (preset) => {
            bitmap.width = 200;
            bitmap.height = 100;

            await optimizeImage(
                createFile(),
                preset,
            );

            expect(context.drawImage)
                .toHaveBeenCalledExactlyOnceWith(
                    bitmap,
                    0,
                    0,
                    200,
                    100,
                );
        },
    );

    it("requests WebP encoding", async () => {
        const result = await optimizeImage(createFile());

        expect(result).toBeInstanceOf(File);
        expect(result.type).toBe("image/webp");
        expect(result.name).toBe("logo.webp");
        expect(result.size).toBe(100);
    });

    it("uses configured image quality", async () => {
        await optimizeImage(createFile());

        expect(canvas.toBlob).toHaveBeenCalledWith(
            expect.any(Function),
            "image/webp",
            0.85,
        );
    });

    it("enables alpha transparency", async () => {
        await optimizeImage(createFile());

        expect(canvas.getContext).toHaveBeenCalledWith(
            "2d",
            { alpha: true },
        );
    });

    it("enables high quality image smoothing", async () => {
        await optimizeImage(createFile());

        expect(context.imageSmoothingEnabled).toBe(true);
        expect(context.imageSmoothingQuality).toBe("high");
    });

    it("rejects invalid files before decoding", async () => {
        await expect(
            optimizeImage(createFile("image/gif")),
        ).rejects.toThrow();

        expect(decodeImage).not.toHaveBeenCalled();
    });

    it("rejects corrupted images", async () => {
        decodeImage.mockRejectedValue(
            new Error("Decode failed"),
        );

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Изображението е повредено",
        );
    });

    it("optimizes images exceeding 40 megapixels", async () => {
        bitmap.width = 8192;
        bitmap.height = 5464;

        const result = await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            1920,
            1281,
        );

        expect(result.type).toBe("image/webp");

        expect(result.size).toBeLessThanOrEqual(
            IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
        );

        expect(bitmap.close).toHaveBeenCalledOnce();
    });
    it("rejects invalid image dimensions", async () => {
        bitmap.width = 0;

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Невалидна резолюция на изображението.",
        );

        expect(context.drawImage).not.toHaveBeenCalled();
        expect(bitmap.close).toHaveBeenCalledOnce();
    });

    it("handles unavailable canvas context", async () => {
        canvas.getContext.mockReturnValue(null);

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Браузърът не поддържа обработка на изображения.",
        );
    });

    it("handles failed image conversion", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => callback(null),
        );

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Неуспешно конвертиране",
        );
    });

    it("rejects unsupported output formats", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => {
                callback(
                    new Blob(["image"], {
                        type: "image/png",
                    }),
                );
            },
        );

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Неуспешно конвертиране",
        );
    });

    it("rejects files when all optimization attempts fail", async () => {
        const oversizedBlob = new Blob(
            [
                new Uint8Array(
                    IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes + 1,
                ),
            ],
            { type: "image/webp" },
        );

        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => {
                callback(oversizedBlob);
            },
        );

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow(
            "Изображението е прекалено голямо дори след оптимизация.",
        );

        expect(canvas.toBlob.mock.calls.length)
            .toBeGreaterThan(6);

        expect(context.drawImage.mock.calls.length)
            .toBeGreaterThan(1);

        expect(bitmap.close).toHaveBeenCalledOnce();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });

    it("reduces quality when the first output exceeds 5 MB", async () => {
        const oversizedBlob = new Blob(
            [
                new Uint8Array(
                    IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes + 1,
                ),
            ],
            { type: "image/webp" },
        );

        canvas.toBlob.mockImplementationOnce(
            (callback: BlobCallback) => {
                callback(oversizedBlob);
            },
        );

        const result = await optimizeImage(createFile());

        expect(canvas.toBlob).toHaveBeenNthCalledWith(
            1,
            expect.any(Function),
            "image/webp",
            0.85,
        );

        expect(canvas.toBlob).toHaveBeenNthCalledWith(
            2,
            expect.any(Function),
            "image/webp",
            0.80,
        );

        expect(context.drawImage).toHaveBeenCalledOnce();

        expect(result.size).toBeLessThanOrEqual(
            IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
        );
    });

    it("reduces dimensions when minimum quality is insufficient", async () => {
        const oversizedBlob = new Blob(
            [
                new Uint8Array(
                    IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes + 1,
                ),
            ],
            { type: "image/webp" },
        );

        for (let attempt = 0; attempt < 6; attempt++) {
            canvas.toBlob.mockImplementationOnce(
                (callback: BlobCallback) => {
                    callback(oversizedBlob);
                },
            );
        }

        const result = await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenNthCalledWith(
            1,
            bitmap,
            0,
            0,
            1920,
            1280,
        );

        expect(context.drawImage).toHaveBeenNthCalledWith(
            2,
            bitmap,
            0,
            0,
            1632,
            1088,
        );

        expect(canvas.toBlob).toHaveBeenNthCalledWith(
            6,
            expect.any(Function),
            "image/webp",
            0.60,
        );

        expect(canvas.toBlob).toHaveBeenNthCalledWith(
            7,
            expect.any(Function),
            "image/webp",
            0.85,
        );

        expect(result.size).toBeLessThanOrEqual(
            IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
        );
    });

    it("accepts optimized files exactly 5 MB", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => {
                callback(
                    new Blob(
                        [
                            new Uint8Array(
                                IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
                            ),
                        ],
                        { type: "image/webp" },
                    ),
                );
            },
        );

        const result = await optimizeImage(createFile());

        expect(result.size).toBe(
            IMAGE_OPTIMIZATION_CONFIG.maxUploadBytes,
        );

        expect(canvas.toBlob).toHaveBeenCalledOnce();
    });

    it("does not upscale images below minimum dimensions", async () => {
        bitmap.width = 200;
        bitmap.height = 100;

        await optimizeImage(createFile());

        expect(context.drawImage).toHaveBeenCalledExactlyOnceWith(
            bitmap,
            0,
            0,
            200,
            100,
        );
    });

    it("releases image resources after success", async () => {
        await optimizeImage(createFile());

        expect(bitmap.close).toHaveBeenCalledOnce();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });

    it("releases image resources after failure", async () => {
        canvas.getContext.mockReturnValue(null);

        await expect(
            optimizeImage(createFile()),
        ).rejects.toThrow();

        expect(bitmap.close).toHaveBeenCalledOnce();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });
});