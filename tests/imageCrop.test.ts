import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { cropImage } from "../src/utils/imageCrop";

function createFile(): File {
    return new File(
        [new Uint8Array(100)],
        "profile.jpg",
        { type: "image/jpeg" },
    );
}

describe("cropImage", () => {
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

    const avatarArea = {
        x: 100,
        y: 200,
        width: 2000,
        height: 2000,
    };

    const coverArea = {
        x: 100,
        y: 200,
        width: 3500,
        height: 1000,
    };

    beforeEach(() => {
        vi.resetAllMocks();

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
                        { type: "image/png" },
                    ),
                );
            },
        );

        vi.stubGlobal(
            "createImageBitmap",
            decodeImage,
        );

        vi.stubGlobal("document", {
            createElement: vi.fn(() => canvas),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("crops avatar to 512 x 512", async () => {
        await cropImage(
            createFile(),
            avatarArea,
            "avatar",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            100,
            200,
            2000,
            2000,
            0,
            0,
            512,
            512,
        );
    });

    it("crops cover using 21:6 proportions", async () => {
        await cropImage(
            createFile(),
            coverArea,
            "cover",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            100,
            200,
            3500,
            1000,
            0,
            0,
            1920,
            549,
        );
    });

    it("preserves crop proportions", async () => {
        await cropImage(
            createFile(),
            {
                x: 0,
                y: 0,
                width: 3000,
                height: 1500,
            },
            "cover",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            3000,
            1500,
            0,
            0,
            1920,
            960,
        );
    });

    it("does not upscale small avatars", async () => {
        await cropImage(
            createFile(),
            {
                x: 0,
                y: 0,
                width: 200,
                height: 200,
            },
            "avatar",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            200,
            200,
            0,
            0,
            200,
            200,
        );
    });

    it("does not upscale small covers", async () => {
        await cropImage(
            createFile(),
            {
                x: 0,
                y: 0,
                width: 700,
                height: 200,
            },
            "cover",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            0,
            0,
            700,
            200,
            0,
            0,
            700,
            200,
        );
    });

    it("uses selected crop coordinates", async () => {
        await cropImage(
            createFile(),
            {
                x: 450,
                y: 750,
                width: 1000,
                height: 1000,
            },
            "avatar",
        );

        expect(context.drawImage).toHaveBeenCalledWith(
            bitmap,
            450,
            750,
            1000,
            1000,
            0,
            0,
            512,
            512,
        );
    });

    it.each([
        { x: -1 },
        { y: -1 },
        { x: NaN },
        { y: Infinity },
        { width: 0 },
        { height: 0 },
        { width: -100 },
        { height: -100 },
        { width: NaN },
        { height: Infinity },
    ])("rejects invalid crop area %o", async (changes) => {
        await expect(
            cropImage(
                createFile(),
                {
                    ...avatarArea,
                    ...changes,
                },
                "avatar",
            ),
        ).rejects.toThrow(
            "Невалидна област за изрязване.",
        );

        expect(decodeImage).not.toHaveBeenCalled();
        expect(context.drawImage).not.toHaveBeenCalled();
    });

    it("enables alpha transparency", async () => {
        await cropImage(
            createFile(),
            avatarArea,
            "avatar",
        );

        expect(canvas.getContext).toHaveBeenCalledWith(
            "2d",
            { alpha: true },
        );
    });

    it("enables high quality image smoothing", async () => {
        await cropImage(
            createFile(),
            avatarArea,
            "avatar",
        );

        expect(
            context.imageSmoothingEnabled,
        ).toBe(true);

        expect(
            context.imageSmoothingQuality,
        ).toBe("high");
    });

    it("returns an intermediate PNG file", async () => {
        const result = await cropImage(
            createFile(),
            avatarArea,
            "avatar",
        );

        expect(result).toBeInstanceOf(File);
        expect(result.type).toBe("image/png");
        expect(result.name).toBe("profile.png");
        expect(result.size).toBe(100);

        expect(canvas.toBlob).toHaveBeenCalledWith(
            expect.any(Function),
            "image/png",
        );
    });

    it("rejects corrupted images", async () => {
        decodeImage.mockRejectedValue(
            new Error("Decode failed"),
        );

        await expect(
            cropImage(
                createFile(),
                avatarArea,
                "avatar",
            ),
        ).rejects.toThrow("Decode failed");

        expect(context.drawImage).not.toHaveBeenCalled();
    });

    it("handles unavailable canvas context", async () => {
        canvas.getContext.mockReturnValue(null);

        await expect(
            cropImage(
                createFile(),
                avatarArea,
                "avatar",
            ),
        ).rejects.toThrow(
            "Неуспешна обработка на изображението.",
        );

        expect(bitmap.close).toHaveBeenCalledOnce();
    });

    it("handles failed PNG encoding", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => callback(null),
        );

        await expect(
            cropImage(
                createFile(),
                avatarArea,
                "avatar",
            ),
        ).rejects.toThrow(
            "Неуспешно изрязване на снимката.",
        );
    });

    it("rejects unsupported output formats", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => {
                callback(
                    new Blob(["image"], {
                        type: "image/jpeg",
                    }),
                );
            },
        );

        await expect(
            cropImage(
                createFile(),
                avatarArea,
                "avatar",
            ),
        ).rejects.toThrow(
            "Неуспешно изрязване на снимката.",
        );
    });

    it("releases image resources after success", async () => {
        await cropImage(
            createFile(),
            avatarArea,
            "avatar",
        );

        expect(bitmap.close).toHaveBeenCalledOnce();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });

    it("releases image resources after failure", async () => {
        canvas.toBlob.mockImplementation(
            (callback: BlobCallback) => callback(null),
        );

        await expect(
            cropImage(
                createFile(),
                avatarArea,
                "avatar",
            ),
        ).rejects.toThrow();

        expect(bitmap.close).toHaveBeenCalledOnce();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });
});