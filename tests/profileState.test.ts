import { describe, expect, it } from "vitest";
import {
  parseProfile, createProfileEditor, profileNameLocked, changeProfileField, changeProfileMode,
  changeProfileSocial, buildProfileUpdate, parseSavedProfile, applySavedProfile,
  parseMediaMutation, applyMediaMutation, ProfileValidationError,
} from "../src/features/profile/profileState";

const raw = {
  id: 12, user_id: 7, full_name: "Customer Name", is_public: true,
  mode: "standard", job_title: "Manager", company: "Original", bio: "Bio",
  phone: "+359881234567", email: "customer@example.com", website: "https://example.com",
  social_links: { linkedin: "https://linkedin.com/in/customer", whatsapp: "https://wa.me/359881234567", unknown: "legacy" },
  jumplink_url: null, avatar_url: "avatars/original.webp", avatar_position: 20,
  cover_image_url: "covers/original.webp", cover_position: 65,
};
const editor = () => createProfileEditor(parseProfile(raw, 7));

describe("profile response and editor state", () => {
  it("initializes a newly created profile with missing nullable DB fields", () => {
    const { draft, media, id, ownerId, isPublic } = parseProfile({ id: 12, user_id: 7, full_name: "Customer", is_public: true, mode: "standard" }, 7);
    expect({ id, ownerId, isPublic }).toEqual({ id: 12, ownerId: 7, isPublic: true });
    expect(draft).toEqual({ full_name: "Customer", job_title: null, company: null, bio: null, phone: null, email: null, website: null, social_links: null, mode: "standard", jumplink_url: null });
    expect(media).toEqual({ avatar_url: null, avatar_position: 50, cover_image_url: null, cover_position: 50 });
  });
  it("normalizes the historic direct mode without discarding editor data", () => {
    const snapshot = parseProfile({ ...raw, mode: "direct", jumplink_url: "https://legacy.example" }, 7);
    expect(snapshot.draft.mode).toBe("exchange");
    expect(snapshot.draft.jumplink_url).toBeNull();
    expect(snapshot.draft.company).toBe("Original");
  });
  it("treats a null mode as standard", () => {
    expect(parseProfile({ ...raw, mode: null }, 7).draft.mode).toBe("standard");
  });
  it("preserves actual profile visibility and positions including zero", () => {
    expect(parseProfile({ ...raw, is_public: false, avatar_position: 0 }, 7)).toMatchObject({ isPublic: false, media: { avatar_position: 0, cover_position: 65 } });
  });
  it("accepts Laravel's empty social array and nullable social entries", () => {
    expect(parseProfile({ ...raw, social_links: [] }, 7).draft.social_links).toBeNull();
    expect(parseProfile({ ...raw, social_links: { viber: null } }, 7).draft.social_links).toEqual({ viber: "" });
  });
  it.each([
    null, [], {}, { ...raw, id: "12" }, { ...raw, id: 0 }, { ...raw, user_id: 8 },
    { ...raw, full_name: null }, { ...raw, is_public: "1" }, { ...raw, mode: "mystery" },
    { ...raw, company: 5 }, { ...raw, avatar_url: 5 }, { ...raw, avatar_position: "50" },
    { ...raw, cover_position: -1 }, { ...raw, avatar_position: 101 }, { ...raw, social_links: [1] },
    { ...raw, social_links: { facebook: 100 } },
  ])("rejects malformed or wrong-owner profile %j", (value) => {
    expect(() => parseProfile(value, 7)).toThrow();
  });
  it("rejects a response for a different profile id", () => {
    expect(() => parseProfile(raw, 7, 99)).toThrow();
  });
  it("keeps the existing name lock and never edits a locked name", () => {
    const state = editor();
    expect(profileNameLocked(state)).toBe(true);
    expect(changeProfileField(state, "full_name", "Different")).toBe(state);
  });
  it("does not mutate the baseline on local edits", () => {
    const initial = editor();
    const next = changeProfileField(initial, "company", "Draft");
    expect(next.draft.company).toBe("Draft");
    expect(next.baseline.company).toBe("Original");
    expect(initial.draft.company).toBe("Original");
  });
});

describe("whitelisted changed-field profile payload", () => {
  it("saves only edited text fields and never media or visibility", () => {
    const state = changeProfileField(editor(), "company", "  New company  ");
    expect(buildProfileUpdate(state)).toEqual({ company: "New company" });
  });
  it("does not emit any request data for an unchanged draft", () => {
    expect(buildProfileUpdate(editor())).toEqual({});
  });
  it("does not treat surrounding whitespace as a change", () => {
    expect(buildProfileUpdate(changeProfileField(editor(), "company", " Original "))).toEqual({});
  });
  it("clears fields with null instead of incidental whitespace", () => {
    expect(buildProfileUpdate(changeProfileField(editor(), "phone", "   "))).toEqual({ phone: null });
  });
  it("includes the name only if it was not previously assigned", () => {
    const initial = createProfileEditor(parseProfile({ ...raw, full_name: "" }, 7));
    expect(buildProfileUpdate(changeProfileField(initial, "full_name", " New Name "))).toEqual({ full_name: "New Name" });
  });
  it("does not accidentally send a modified name even if a stale caller bypasses the reducer", () => {
    const state = editor();
    const result = buildProfileUpdate({ ...state, draft: { ...state.draft, full_name: "Wrong", company: "Change" } });
    expect(result).toEqual({ company: "Change" });
  });
  it.each([
    ["job_title", "x".repeat(256)], ["company", "x".repeat(256)], ["phone", "1".repeat(51)],
    ["email", "not-an-email"], ["email", "x".repeat(256)+"@example.com"],
    ["website", "javascript:alert(1)"], ["website", "ftp://example.com"],
    ["website", "https://"], ["website", "https://example.com/"+"x".repeat(260)],
  ] as const)("validates changed %s against profile limits", (key, value) => {
    expect(() => buildProfileUpdate(changeProfileField(editor(), key, value))).toThrow(ProfileValidationError);
  });
  it("permits max-length unicode text and does not impose a new bio limit", () => {
    const state = changeProfileField(changeProfileField(editor(), "company", "🧡".repeat(255)), "bio", "b".repeat(3000));
    expect(buildProfileUpdate(state)).toEqual({ company: "🧡".repeat(255), bio: "b".repeat(3000) });
  });
  it("preserves unchanged legacy website values when saving another field", () => {
    const state = createProfileEditor(parseProfile({ ...raw, website: "legacy value" }, 7));
    expect(buildProfileUpdate(changeProfileField(state, "company", "New"))).toEqual({ company: "New" });
  });
  it("saves mode and jump URL as an atomic pair", () => {
    let state = changeProfileMode(editor(), "jumplink");
    state = changeProfileField(state, "jumplink_url", "https://example.com/path");
    expect(buildProfileUpdate(state)).toEqual({ mode: "jumplink", jumplink_url: "https://example.com/path" });
  });
  it("clears a jump URL when switching to another mode", () => {
    const start = createProfileEditor(parseProfile({ ...raw, mode: "jumplink", jumplink_url: "https://example.com" }, 7));
    const state = changeProfileMode(start, "connect");
    expect(state.draft.jumplink_url).toBeNull();
    expect(buildProfileUpdate(state)).toEqual({ mode: "connect", jumplink_url: null });
  });
  it("rejects a non-http jump URL", () => {
    const state = changeProfileField(changeProfileMode(editor(), "jumplink"), "jumplink_url", "data:text/html,test");
    expect(() => buildProfileUpdate(state)).toThrow(ProfileValidationError);
  });
  it("leaves existing social conversion behavior intact and keeps unrelated legacy links", () => {
    const state = changeProfileSocial(editor(), "telegram", "@customer");
    expect(buildProfileUpdate(state)).toEqual({ social_links: { ...raw.social_links, telegram: "https://t.me/customer" } });
  });
  it("does not send untouched social links", () => {
    expect(buildProfileUpdate(changeProfileField(editor(), "bio", "new"))).not.toHaveProperty("social_links");
  });
  it("validates social link length", () => {
    expect(() => buildProfileUpdate(changeProfileSocial(editor(), "instagram", "https://example.com/"+"a".repeat(500)))).toThrow(ProfileValidationError);
  });
});

describe("reconcile profile save and media independently", () => {
  it("uses the saved server data without reloading or replacing media", () => {
    const state = changeProfileField(editor(), "company", "New company");
    const saved = parseSavedProfile({ ...raw, company: "New company", avatar_url: "avatars/remote.webp" }, 7, 12, { company: "New company" });
    const result = applySavedProfile(state, state.draft, saved);
    expect(result.draft.company).toBe("New company");
    expect(result.baseline.company).toBe("New company");
    expect(result.media).toBe(state.media);
    expect(buildProfileUpdate(result)).toEqual({});
  });
  it("retains edits made while Save is in flight, updating the baseline only", () => {
    const submitted = changeProfileField(editor(), "company", "First");
    const current = changeProfileField(changeProfileField(submitted, "company", "Second"), "bio", "New bio");
    const result = applySavedProfile(current, submitted.draft, parseProfile({ ...raw, company: "First" }, 7));
    expect(result.baseline.company).toBe("First");
    expect(result.draft.company).toBe("Second");
    expect(buildProfileUpdate(result)).toEqual({ company: "Second", bio: "New bio" });
  });
  it("retains a newer mode and jump URL as a pair", () => {
    const start = changeProfileMode(editor(), "exchange");
    const current = changeProfileField(changeProfileMode(start, "jumplink"), "jumplink_url", "https://example.net");
    const result = applySavedProfile(current, start.draft, parseProfile({ ...raw, mode: "exchange" }, 7));
    expect(result.draft).toMatchObject({ mode: "jumplink", jumplink_url: "https://example.net" });
  });
  it("retains per-social-key edits while accepting normalized saved links", () => {
    const submitted = changeProfileSocial(editor(), "telegram", "@first");
    const current = changeProfileSocial(submitted, "instagram", "https://instagram.com/new");
    const saved = parseProfile({ ...raw, social_links: { ...raw.social_links, telegram: "https://t.me/first" } }, 7);
    const result = applySavedProfile(current, submitted.draft, saved);
    expect(result.draft.social_links).toMatchObject({ telegram: "https://t.me/first", instagram: "https://instagram.com/new" });
    expect(result.baseline.social_links).not.toHaveProperty("instagram");
  });
  it("discards save responses for a different profile identity", () => {
    const state = editor();
    expect(applySavedProfile(state, state.draft, parseProfile({ ...raw, id: 13 }, 7))).toBe(state);
  });
  it("rejects an incomplete save response missing a submitted field", () => {
    const missing: Record<string, unknown> = { ...raw };
    delete missing.company;
    expect(() => parseSavedProfile(missing, 7, 12, { company: "New" })).toThrow();
  });
  it("changes avatar only, preserving an unsaved draft and the cover", () => {
    const state = changeProfileField(editor(), "company", "Unsaved");
    const mutation = parseMediaMutation({ ok: true, profile: { ...raw, avatar_url: "avatars/new.webp", avatar_position: 50, company: "Stale server copy" } }, 7, 12, "avatar", "upload");
    const result = applyMediaMutation(state, mutation);
    expect(result.media).toEqual({ ...state.media, avatar_url: "avatars/new.webp", avatar_position: 50 });
    expect(result.draft).toBe(state.draft);
    expect(result.baseline).toBe(state.baseline);
    expect(buildProfileUpdate(result)).toEqual({ company: "Unsaved" });
  });
  it("removes cover without changing avatar, text, social links or mode", () => {
    const state = changeProfileMode(changeProfileSocial(editor(), "telegram", "new"), "exchange");
    const mutation = parseMediaMutation({ ok: true, profile: { ...raw, cover_image_url: null, cover_position: 50 } }, 7, 12, "cover", "remove");
    const result = applyMediaMutation(state, mutation);
    expect(result.media).toEqual({ ...state.media, cover_image_url: null, cover_position: 50 });
    expect(result.draft).toBe(state.draft);
  });
  it("does not apply mutations from a different owner or profile", () => {
    const state = editor();
    const mutation = { id: 12, ownerId: 8, kind: "avatar" as const, url: "avatars/new.webp", position: 50 };
    expect(applyMediaMutation(state, mutation)).toBe(state);
    expect(applyMediaMutation(state, { ...mutation, ownerId: 7, id: 99 })).toBe(state);
  });
  it.each([
    null, {}, { ok: false, profile: raw }, { ok: true, profile: null },
    { ok: true, profile: { ...raw, user_id: 8 } }, { ok: true, profile: { ...raw, id: 99 } },
    { ok: true, profile: { ...raw, avatar_url: null } },
    { ok: true, profile: { ...raw, avatar_url: "covers/new.webp" } },
    { ok: true, profile: { ...raw, avatar_url: "avatars/../../other.webp" } },
    { ok: true, profile: { ...raw, avatar_url: "avatars/new.png" } },
    { ok: true, profile: { ...raw, avatar_position: null } },
  ])("rejects unverified or malformed upload result %j", (value) => {
    expect(() => parseMediaMutation(value, 7, 12, "avatar", "upload")).toThrow();
  });
  it.each([
    { ...raw, avatar_url: "avatars/old.webp", avatar_position: 50 },
    { ...raw, avatar_url: null, avatar_position: 20 },
    { ...raw, avatar_url: null, avatar_position: null },
  ])("requires the actual server deletion and a centered position", (profile) => {
    expect(() => parseMediaMutation({ ok: true, profile }, 7, 12, "avatar", "remove")).toThrow();
  });
});
