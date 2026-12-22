import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { optimizeImage } from "../src/utils/imageOptimization";
import { uploadTemporaryLogo } from "../src/features/commerce/uploadTemporaryLogo";

vi.mock("../src/api/client", () => ({
    default: {
        post: vi.fn(),
    },
}));

vi.mock("../src/utils/imageOptimization", () => ({
    optimizeImage: vi.fn(),
}));

const validLogo = {
    url: "/storage/uploads/tmp/logo.webp",
    path: "uploads/tmp/logo.webp",
    upload_token: "a".repeat(64),
    expires_at: "2099-12-19T10:00:00Z",
};

function createFile(
    type = "image/png",
    size = 100,
): File {
    return new File(
        [new Uint8Array(size)],
        "logo",
        { type },
    );
}

const optimizedFile = new File(
    [new Uint8Array(50)],
    "logo.webp",
    { type: "image/webp" },
);

describe("uploadTemporaryLogo", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        vi.mocked(optimizeImage)
            .mockResolvedValue(optimizedFile);

        vi.mocked(api.post).mockResolvedValue({
            data: { ...validLogo },
        });
    });

    it.each([
        "image/png",
        "image/jpeg",
        "image/webp",
    ])("optimizes %s before upload", async (type) => {
        const file = createFile(type);

        const result = await uploadTemporaryLogo(file);

        expect(result).toEqual(validLogo);

        expect(optimizeImage)
            .toHaveBeenCalledExactlyOnceWith(file, "logo");

        expect(api.post).toHaveBeenCalledTimes(1);

        const [endpoint, form] =
            vi.mocked(api.post).mock.calls[0];

        expect(endpoint).toBe(
            "/public/product-logo-upload",
        );

        expect(form).toBeInstanceOf(FormData);

        expect((form as FormData).get("file"))
            .toEqual(optimizedFile);
    });

    it("optimizes original files larger than 5 MB", async () => {
        const file = createFile(
            "image/png",
            10 * 1024 * 1024,
        );

        await expect(
            uploadTemporaryLogo(file),
        ).resolves.toEqual(validLogo);

        expect(optimizeImage)
            .toHaveBeenCalledWith(file, "logo");

        const [, form] =
            vi.mocked(api.post).mock.calls[0];

        expect((form as FormData).get("file"))
            .toEqual(optimizedFile);
    });

    it("does not upload when optimization fails", async () => {
        vi.mocked(optimizeImage).mockRejectedValue(
            new Error("Optimization failed"),
        );

        await expect(
            uploadTemporaryLogo(createFile()),
        ).rejects.toThrow("Optimization failed");

        expect(api.post).not.toHaveBeenCalled();
    });

    it("does not upload when original validation fails", async () => {
        vi.mocked(optimizeImage).mockRejectedValue(
            new Error(
                "Изображението не трябва да надвишава 25 MB.",
            ),
        );

        await expect(
            uploadTemporaryLogo(
                createFile("image/png", 26 * 1024 * 1024),
            ),
        ).rejects.toThrow("25 MB");

        expect(api.post).not.toHaveBeenCalled();
    });

    it.each([
        ["missing URL", { url: undefined }],
        ["missing path", { path: undefined }],
        ["missing token", { upload_token: undefined }],
        ["invalid token", { upload_token: "invalid" }],
        ["missing expiration", { expires_at: undefined }],
        ["invalid expiration", { expires_at: "invalid" }],
        ["expired upload", {
            expires_at: "2000-01-01T00:00:00Z",
        }],
        ["permanent path", {
            path: "orders/1/logos/logo.webp",
        }],
        ["invalid extension", {
            path: "uploads/tmp/logo.png",
        }],
        ["path traversal", {
            path: "uploads/tmp/../logo.webp",
        }],
    ])("rejects API response with %s", async (_, changes) => {
        vi.mocked(api.post).mockResolvedValue({
            data: {
                ...validLogo,
                ...changes,
            },
        });

        await expect(
            uploadTemporaryLogo(createFile()),
        ).rejects.toThrow(
            "Сървърът не върна валидни данни за каченото лого.",
        );
    });

    it("rejects an empty API response", async () => {
        vi.mocked(api.post).mockResolvedValue({
            data: null,
        });

        await expect(
            uploadTemporaryLogo(createFile()),
        ).rejects.toThrow();
    });

    it("propagates network errors", async () => {
        vi.mocked(api.post).mockRejectedValue(
            new Error("Network error"),
        );

        await expect(
            uploadTemporaryLogo(createFile()),
        ).rejects.toThrow("Network error");
    });
});