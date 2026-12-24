import { beforeEach, describe, expect, it, vi } from "vitest";
import api, { authSession } from "../src/api/client";
import { optimizeImage } from "../src/utils/imageOptimization";
import { getProfile, saveProfile, uploadProfileMedia, removeProfileMedia } from "../src/api/profile";

vi.mock("../src/api/client", () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
  authSession: { getToken: vi.fn(), getSnapshot: vi.fn() },
}));
vi.mock("../src/utils/imageOptimization", () => ({ optimizeImage: vi.fn() }));

const owner = { id: 7, name: "Customer", email: "customer@example.com", role: "user" as const, permissions: [] };
const raw = {
  id: 12, user_id: 7, full_name: "Customer", is_public: true, company: "Original", mode: "standard",
  avatar_url: "avatars/new.webp", avatar_position: 50, cover_image_url: "covers/new.webp", cover_position: 30,
};
const image = new File(["original"], "image.png", { type: "image/png" });
const optimized = new File(["webp"], "image.webp", { type: "image/webp" });
const signal = () => new AbortController().signal;

function authenticate(token = "token-7", id = 7) {
  vi.mocked(authSession.getSnapshot).mockReturnValue({ status: "authenticated", user: { ...owner, id } });
  vi.mocked(authSession.getToken).mockReturnValue(token);
}

beforeEach(() => {
  vi.resetAllMocks();
  authenticate();
  vi.mocked(api.get).mockResolvedValue({ data: raw });
  vi.mocked(api.put).mockResolvedValue({ data: { ...raw, company: "Edited" } });
  vi.mocked(api.post).mockResolvedValue({ data: { ok: true, profile: raw } });
  vi.mocked(api.delete).mockResolvedValue({ data: { ok: true, profile: { ...raw, avatar_url: null, avatar_position: 50 } } });
  vi.mocked(optimizeImage).mockResolvedValue(optimized);
});

describe("profile API session and response contract", () => {
  it("pins the authenticated owner on profile load", async () => {
    const abort = signal();
    expect((await getProfile(7, abort)).ownerId).toBe(7);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/profile", {
      timeout: 15_000, signal: abort, headers: { Authorization: "Bearer token-7" },
    });
  });
  it("does not load another user's profile", async () => {
    await expect(getProfile(8, signal())).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it.each(["anonymous", "checking", "unavailable"] as const)("blocks profile operations before verified authentication: %s", async (status) => {
    vi.mocked(authSession.getSnapshot).mockReturnValue({ status, user: null });
    await expect(getProfile(7, signal())).rejects.toThrow();
    await expect(saveProfile(7, 12, { company: "Edited" }, signal())).rejects.toThrow();
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, signal())).rejects.toThrow();
    await expect(removeProfileMedia(7, 12, "avatar", signal())).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(api.delete).not.toHaveBeenCalled();
    expect(optimizeImage).not.toHaveBeenCalled();
  });
  it("blocks authenticated snapshots without a credential", async () => {
    vi.mocked(authSession.getToken).mockReturnValue(null);
    await expect(getProfile(7, signal())).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("does not dispatch an aborted request", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(getProfile(7, controller.signal)).rejects.toThrow();
    expect(api.get).not.toHaveBeenCalled();
  });
  it("rejects profile information returned for another owner", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...raw, user_id: 8 } });
    await expect(getProfile(7, signal())).rejects.toThrow();
  });
  it("discards a delayed load after a token change", async () => {
    vi.mocked(api.get).mockImplementationOnce(async () => {
      authenticate("new-session");
      return { data: raw };
    });
    await expect(getProfile(7, signal())).rejects.toThrow();
  });
  it("saves only supplied editable fields and uses the actual response", async () => {
    const abort = signal();
    const result = await saveProfile(7, 12, { company: "Edited" }, abort);
    expect(result.draft.company).toBe("Edited");
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/profile", { company: "Edited" }, {
      timeout: 15_000, signal: abort, headers: { Authorization: "Bearer token-7" },
    });
    expect(api.get).not.toHaveBeenCalled();
  });
  it("discards a delayed save under a different account", async () => {
    vi.mocked(api.put).mockImplementationOnce(async () => {
      authenticate("token-8", 8);
      return { data: raw };
    });
    await expect(saveProfile(7, 12, { company: "Edited" }, signal())).rejects.toThrow();
  });
  it("rejects an incorrect profile id from the save endpoint", async () => {
    vi.mocked(api.put).mockResolvedValueOnce({ data: { ...raw, id: 55 } });
    await expect(saveProfile(7, 12, { company: "Edited" }, signal())).rejects.toThrow();
  });
  it("propagates save failures without treating them as successful", async () => {
    vi.mocked(api.put).mockRejectedValueOnce(new Error("network"));
    await expect(saveProfile(7, 12, { company: "Edited" }, signal())).rejects.toThrow("network");
  });
});

describe("optimized profile media operations", () => {
  it.each(["avatar", "cover"] as const)("uses the shared optimizer and multipart field for %s", async (kind) => {
    const abort = signal();
    const mutation = await uploadProfileMedia(7, 12, kind, image, 50, abort);
    expect(optimizeImage).toHaveBeenCalledExactlyOnceWith(image, kind);
    const [url, form, config] = vi.mocked(api.post).mock.calls[0];
    expect(url).toBe(`/profile/${kind}`);
    expect(form).toBeInstanceOf(FormData);
    expect((form as FormData).get(kind)).toMatchObject({ name: "image.webp", type: "image/webp" });
    expect((form as FormData).get("position")).toBe("50");
    expect(config).toEqual({ timeout: 30_000, signal: abort, headers: { Authorization: "Bearer token-7" } });
    expect(mutation.kind).toBe(kind);
  });
  it.each([-1, 101, NaN, Infinity])("rejects invalid media position %s before optimization", async (position) => {
    await expect(uploadProfileMedia(7, 12, "avatar", image, position, signal())).rejects.toThrow();
    expect(optimizeImage).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("does not upload the selected file under a different session after optimization", async () => {
    vi.mocked(optimizeImage).mockImplementationOnce(async () => {
      authenticate("token-8", 8);
      return optimized;
    });
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, signal())).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("does not upload if the same account receives a different token during optimization", async () => {
    vi.mocked(optimizeImage).mockImplementationOnce(async () => {
      authenticate("new-token");
      return optimized;
    });
    await expect(uploadProfileMedia(7, 12, "cover", image, 50, signal())).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("does not dispatch a media request when navigating away during optimization", async () => {
    const controller = new AbortController();
    vi.mocked(optimizeImage).mockImplementationOnce(async () => {
      controller.abort();
      return optimized;
    });
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, controller.signal)).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("propagates optimization failure before upload", async () => {
    vi.mocked(optimizeImage).mockRejectedValueOnce(new Error("invalid image"));
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, signal())).rejects.toThrow("invalid image");
    expect(api.post).not.toHaveBeenCalled();
  });
  it("rejects a response with missing media even when ok is true", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { ok: true } });
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, signal())).rejects.toThrow();
  });
  it("discards a delayed upload after credential change", async () => {
    vi.mocked(api.post).mockImplementationOnce(async () => {
      authenticate("new-token");
      return { data: { ok: true, profile: raw } };
    });
    await expect(uploadProfileMedia(7, 12, "avatar", image, 50, signal())).rejects.toThrow();
  });
  it("removes media using the pinned authenticated endpoint", async () => {
    const abort = signal();
    expect(await removeProfileMedia(7, 12, "avatar", abort)).toEqual({ id: 12, ownerId: 7, kind: "avatar", url: null, position: 50 });
    expect(api.delete).toHaveBeenCalledExactlyOnceWith("/profile/avatar", {
      timeout: 15_000, signal: abort, headers: { Authorization: "Bearer token-7" },
    });
  });
  it("does not invent deletion success if the server response still has an image", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({ data: { ok: true, profile: raw } });
    await expect(removeProfileMedia(7, 12, "avatar", signal())).rejects.toThrow();
  });
});
