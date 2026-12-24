import { describe, expect, it } from "vitest";
import type { SiteSection } from "../src/api/siteContent";
import {
  applySectionVisibility, assertSectionIds, firstSection, isDirtyDraft, isSitePageKey, isSiteSectionType,
  moveSectionIds, nextSectionPosition, openNewDraft, openSectionDraft, parseAdminSection, parseAdminSections,
  parseSiteUpload, reconcileSiteDraft, sectionSavePayload, updateSiteDraft,
} from "../src/features/siteEditor/state";

const section: SiteSection = {
  id: 1, page_key: "home", key: "benefits", title: "Benefits", type: "benefits",
  position: 2, is_active: true, content: { heading: "Original", items: [{ text: "One" }] },
  settings: { theme: "light" }, deleted_at: null,
};
const other: SiteSection = { ...section, id: 2, key: "hero", type: "hero", position: 5 };
const newSection = { ...section, key: "section_new", is_active: false };
const image = { path: "site-media/images/abc-123.webp", url: "/storage/site-media/images/abc-123.webp", type: "image", mime: "image/webp" };

describe("CMS response validation", () => {
  it.each(["home", "qr-digitalcard", "qr-menu", "google-reviews"])("accepts page %s", page => expect(isSitePageKey(page)).toBe(true));
  it.each(["", "unknown", null, 2])("rejects page %s", page => expect(isSitePageKey(page)).toBe(false));
  it.each(["hero", "cta", "products", "gallery"])("accepts type %s", type => expect(isSiteSectionType(type)).toBe(true));
  it.each(["", null, "html", "unknown"])("rejects type %s", type => expect(isSiteSectionType(type)).toBe(false));
  it("normalizes Laravel empty arrays and nullable settings", () => {
    expect(parseAdminSection({ ...section, content: [], settings: [] }, "home").content).toEqual({});
    expect(parseAdminSection({ ...section, settings: null }, "home").settings).toEqual({});
  });
  it("requires the requested page", () => expect(() => parseAdminSection(section, "qr-menu")).toThrow());
  it.each([
    null, {}, { ...section, id: 0 }, { ...section, id: "1" }, { ...section, key: "Bad Key" },
    { ...section, title: "" }, { ...section, position: -1 }, { ...section, position: 1.5 },
    { ...section, is_active: 1 }, { ...section, content: "bad" }, { ...section, settings: [1] },
    { ...section, type: "unknown" }, { ...section, deleted_at: "2026-01-01" },
  ])("rejects malformed or deleted live section %#", value => expect(() => parseAdminSection(value, "home")).toThrow());
  it("requires deleted_at for trashed sections", () => {
    expect(() => parseAdminSection(section, "home", true)).toThrow();
    expect(parseAdminSection({ ...section, deleted_at: "2026-01-01" }, "home", true).deleted_at).toBe("2026-01-01");
  });
  it.each([null, {}, [section, section], [section, { ...other, key: section.key }], [section, { ...other, page_key: "qr-menu" }]].map(value => [value]))("rejects invalid collection %#", value => expect(() => parseAdminSections(value, "home")).toThrow());
  it("accepts an empty collection", () => expect(parseAdminSections([], "home")).toEqual([]));
});

describe("CMS drafts", () => {
  it("copies nested data without changing the saved record or baseline", () => {
    const session = openSectionDraft(section, "home");
    const items = session.draft.content.items as { text: string }[];
    items[0].text = "Changed";
    expect((section.content.items as { text: string }[])[0].text).toBe("One");
    expect((session.baseline?.content.items as { text: string }[])[0].text).toBe("One");
    expect(isDirtyDraft(session)).toBe(true);
  });
  it("does not mark an unchanged record dirty", () => expect(isDirtyDraft(openSectionDraft(section, "home"))).toBe(false));
  it("recognizes edits and exact reversal", () => {
    const session = openSectionDraft(section, "home");
    const edited = updateSiteDraft(session, session.token, draft => ({ ...draft, title: "Changed" }));
    expect(isDirtyDraft(edited)).toBe(true);
    const reverted = updateSiteDraft(edited, session.token, draft => ({ ...draft, title: section.title }));
    expect(isDirtyDraft(reverted)).toBe(false);
  });
  it("ignores key order in JSON objects", () => {
    const session = openSectionDraft(section, "home");
    const reordered = updateSiteDraft(session, session.token, draft => ({ ...draft, content: { items: draft.content.items, heading: draft.content.heading } }));
    expect(isDirtyDraft(reordered)).toBe(false);
  });
  it("recognizes a new unsaved section", () => expect(isDirtyDraft(openNewDraft(newSection, "home"))).toBe(true));
  it("ignores stale callbacks from previous sections", () => {
    const first = openSectionDraft(section, "home");
    const second = openSectionDraft(other, "home");
    expect(updateSiteDraft(second, first.token, draft => ({ ...draft, title: "Wrong page" }))).toBe(second);
  });
  it("ignores callbacks when there is no draft", () => expect(updateSiteDraft(null, Symbol(), draft => draft)).toBe(null));
  it("protects the section identity and position against editor callbacks", () => {
    const session = openSectionDraft(section, "home");
    const changed = updateSiteDraft(session, session.token, draft => ({ ...draft, key: "other", page_key: "qr-menu", position: 0, title: "Edited" }));
    expect(changed?.draft).toMatchObject({ key: section.key, page_key: "home", position: 2, title: "Edited" });
  });
  it("creates an allowlisted write payload with trimmed title", () => {
    const input = sectionSavePayload({ ...section, title: "  New  " }, "home", false);
    expect(input.title).toBe("New");
    expect(input).not.toHaveProperty("id");
    expect(input).not.toHaveProperty("deleted_at");
  });
  it.each(["", "   ", "a".repeat(256)])("rejects invalid title %#", title => expect(() => sectionSavePayload({ ...section, title }, "home", false)).toThrow());
  it("rejects a mismatched write page", () => expect(() => sectionSavePayload(section, "qr-menu", false)).toThrow());
  it("rejects an empty new section but allows empty legacy content on update", () => {
    expect(() => sectionSavePayload({ ...section, content: {} }, "home", true)).toThrow();
    expect(sectionSavePayload({ ...section, content: {} }, "home", false).content).toEqual({});
  });
  it("uses a separate token for reopening the same section", () => expect(openSectionDraft(section, "home").token).not.toBe(openSectionDraft(section, "home").token));
});

describe("CMS collection reconciliation", () => {
  it("prefers the hero when initially selecting", () => expect(firstSection([section, other])?.id).toBe(other.id));
  it("appends after the last stored position rather than array length", () => expect(nextSectionPosition([section, other])).toBe(6));
  it("starts an empty page at zero", () => expect(nextSectionPosition([])).toBe(0));
  it("computes complete reordered IDs without mutating the list", () => {
    const items = [section, other];
    expect(moveSectionIds(items, 0, 1)).toEqual([2, 1]);
    expect(items[0].id).toBe(1);
  });
  it.each([[-1, 1], [1, 1], [0, -1], [0, 2], [0.5, 1]])("rejects invalid move %s/%s", (index, delta) => expect(moveSectionIds([section, other], index, delta)).toBe(null));
  it.each([[], [0], [1, 1], [1.2], ["2"]].map(value => [value]))("rejects invalid reorder IDs %#", ids => expect(() => assertSectionIds(ids)).toThrow());
  it("preserves dirty content and updates the saved position after reorder", () => {
    const initial = openSectionDraft(section, "home");
    const edited = updateSiteDraft(initial, initial.token, draft => ({ ...draft, title: "Edited" }));
    const result = reconcileSiteDraft(edited, [{ ...section, position: 1 }, other], "home");
    expect(result?.draft).toMatchObject({ title: "Edited", position: 1 });
    expect(result?.baseline?.position).toBe(1);
    expect(isDirtyDraft(result)).toBe(true);
  });
  it("applies server visibility without overwriting dirty content", () => {
    const initial = openSectionDraft(section, "home");
    const edited = updateSiteDraft(initial, initial.token, draft => ({ ...draft, title: "Edited" }));
    const result = applySectionVisibility(edited, { ...section, is_active: false }, "home");
    expect(result?.draft).toMatchObject({ title: "Edited", is_active: false });
    expect(isDirtyDraft(result)).toBe(true);
  });
  it("recovers a create whose response was lost by its unique key", () => {
    const initial = openNewDraft(newSection, "home");
    const result = reconcileSiteDraft(initial, [{ ...newSection, id: 9 }], "home");
    expect(result?.selected).toBe(9);
    expect(isDirtyDraft(result)).toBe(false);
  });
  it("recognizes a previously uncertain save when server data matches", () => {
    const initial = openSectionDraft(section, "home");
    const edited = updateSiteDraft(initial, initial.token, draft => ({ ...draft, title: "Edited" }));
    expect(isDirtyDraft(reconcileSiteDraft(edited, [{ ...section, title: "Edited" }], "home"))).toBe(false);
  });
  it("retains a dirty edit when the section disappeared", () => {
    const initial = openSectionDraft(section, "home");
    const edited = updateSiteDraft(initial, initial.token, draft => ({ ...draft, title: "Edited" }));
    expect(reconcileSiteDraft(edited, [other], "home")).toBe(edited);
  });
  it("selects another section after an unedited section disappeared", () => expect(reconcileSiteDraft(openSectionDraft(section, "home"), [other], "home")?.selected).toBe(2));
  it("repositions an unsaved new section after refresh", () => expect(reconcileSiteDraft(openNewDraft(newSection, "home"), [other], "home")?.draft.position).toBe(6));
});

describe("CMS media response", () => {
  it("accepts the site's WebP response", () => expect(parseSiteUpload(image)).toBe(image.url));
  it.each([
    null, {}, { ...image, type: "video" }, { ...image, mime: "image/jpeg" },
    { ...image, path: "products/abc.webp" }, { ...image, url: "javascript:alert(1)" },
    { ...image, url: "/storage/site-media/images/different.webp" },
    { ...image, path: "site-media/images/../bad.webp", url: "/storage/site-media/images/../bad.webp" },
  ])("rejects malformed upload response %#", value => expect(() => parseSiteUpload(value)).toThrow());
});
