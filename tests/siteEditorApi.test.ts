import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "../src/api/client";
import { optimizeImage } from "../src/utils/imageOptimization";
import {
  deleteSection, duplicateSection, getAdminSections, getPublicSections, getTrashedSections,
  reorderSections, restoreSection, saveSection, setSectionVisibility, uploadSiteImage, type SiteSection,
} from "../src/api/siteContent";

vi.mock("../src/api/client", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock("../src/utils/imageOptimization", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/utils/imageOptimization")>(),
  optimizeImage: vi.fn(),
}));

const page = "qr-menu";
const section: SiteSection = { id: 1, key: "qr_menu_section", page_key: page, title: "Menu", type: "cards",
  position: 0, is_active: false, content: { heading: "Menu" }, settings: {}, deleted_at: null };
const other = { ...section, id: 2, key: "second", position: 1 };
const config = { params: { page_key: page } };
const expectedPayload = { page_key: page, key: section.key, title: section.title, type: section.type,
  position: section.position, is_active: section.is_active, content: section.content, settings: section.settings };
const image = { type: "image", mime: "image/webp", path: "site-media/images/test.webp", url: "/storage/site-media/images/test.webp" };
const input = new File(["input"], "test.png", { type: "image/png" });
const optimized = new File(["webp"], "test.webp", { type: "image/webp" });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: [section] });
  vi.mocked(api.post).mockResolvedValue({ data: section });
  vi.mocked(api.put).mockResolvedValue({ data: section });
  vi.mocked(api.delete).mockResolvedValue({ data: {} });
  vi.mocked(optimizeImage).mockResolvedValue(optimized);
});

describe("CMS API page scope and validation", () => {
  it("loads the requested admin page", async () => {
    expect(await getAdminSections(page)).toEqual([section]);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/admin/site/sections", config);
  });
  it("keeps the existing public endpoint unchanged", async () => {
    const raw = [{ ...section, settings: [] }];
    vi.mocked(api.get).mockResolvedValue({ data: raw });
    expect(await getPublicSections(page)).toBe(raw);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/public/site-sections", config);
  });
  it("rejects a cross-page response", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ ...section, page_key: "home" }] });
    await expect(getAdminSections(page)).rejects.toThrow();
  });
  it("creates a section without server identity fields", async () => {
    await saveSection(section, undefined, page);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/site/sections", expectedPayload, config);
  });
  it("updates the selected section on the selected page", async () => {
    await saveSection(section, section.id, page);
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/1", expectedPayload, config);
  });
  it("rejects a mismatched save response", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: other });
    await expect(saveSection(section, 1, page)).rejects.toThrow();
  });
  it("rejects a cross-page save before making the request", async () => {
    await expect(saveSection(section, 1, "home")).rejects.toThrow();
    expect(api.put).not.toHaveBeenCalled();
  });
  it("uses visibility-only updates", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { ...section, is_active: true } });
    expect((await setSectionVisibility(1, true, page)).is_active).toBe(true);
    expect(api.put).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/1", { is_active: true }, config);
  });
  it("rejects an unexpected visibility response", async () => {
    await expect(setSectionVisibility(1, true, page)).rejects.toThrow();
  });
  it("loads the page-specific trash", async () => {
    const deleted = { ...section, deleted_at: "2026-01-01" };
    vi.mocked(api.get).mockResolvedValue({ data: [deleted] });
    expect(await getTrashedSections(page)).toEqual([deleted]);
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/trashed", config);
  });
  it("deletes only the identified section", async () => {
    await deleteSection(1, page);
    expect(api.delete).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/1", config);
  });
  it("restores only the identified section", async () => {
    expect(await restoreSection(1, page)).toEqual(section);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/1/restore", {}, config);
  });
  it("rejects a wrong restore identity", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: other });
    await expect(restoreSection(1, page)).rejects.toThrow();
  });
  it("duplicates into a new hidden section", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: other });
    expect(await duplicateSection(1, page)).toEqual(other);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/1/duplicate", {}, config);
  });
  it("rejects a duplicate with the same identity", async () => await expect(duplicateSection(1, page)).rejects.toThrow());
  it("rejects a visible duplicate", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { ...other, is_active: true } });
    await expect(duplicateSection(1, page)).rejects.toThrow();
  });
  it("reorders the complete page list", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: [{ ...other, position: 0 }, { ...section, position: 1 }] });
    expect((await reorderSections([2, 1], page)).map(item => item.id)).toEqual([2, 1]);
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/site/sections/reorder", { ids: [2, 1] }, config);
  });
  it("rejects mismatched reorder response", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: [section, other] });
    await expect(reorderSections([2, 1], page)).rejects.toThrow();
  });
  it.each([[], [0], [1, 1]].map(ids => [ids]))("rejects invalid reorder IDs %#", async ids => {
    await expect(reorderSections(ids, page)).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it.each([0, -1, 1.5])("rejects invalid mutation ID %s", async id => {
    await expect(deleteSection(id, page)).rejects.toThrow();
    await expect(restoreSection(id, page)).rejects.toThrow();
    await expect(duplicateSection(id, page)).rejects.toThrow();
    await expect(setSectionVisibility(id, true, page)).rejects.toThrow();
    await expect(saveSection(section, id, page)).rejects.toThrow();
    expect(api.delete).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("CMS site image uploads", () => {
  it("uses the optimized file and site permission purpose", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: image });
    expect(await uploadSiteImage(input)).toBe(image.url);
    expect(optimizeImage).toHaveBeenCalledExactlyOnceWith(input, "site");
    const [url, body] = vi.mocked(api.post).mock.calls[0];
    expect(url).toBe("/admin/site/media");
    expect((body as FormData).get("purpose")).toBe("site");
    expect(((body as FormData).get("file") as File).type).toBe("image/webp");
  });
  it.each([new File([], "empty.webp", { type: "image/webp" }), input, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.webp", { type: "image/webp" })])("blocks invalid optimized result %#", async file => {
    vi.mocked(optimizeImage).mockResolvedValue(file);
    await expect(uploadSiteImage(input)).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("rejects an unexpected image response", async () => await expect(uploadSiteImage(input)).rejects.toThrow());
});
