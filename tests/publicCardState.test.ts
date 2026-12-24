import { describe, expect, it } from "vitest";
import { buildLeadPayload, cardVisibility, isPublicCardUid, normalizeMode, parsePublicCard, publicCardPath, type PublicLead } from "../src/features/publicCard/state";
import { buildVCard, escapeVCardText } from "../src/features/publicCard/vcard";
import { buildProfileUpdate, changeProfileField, changeProfileSocial, createProfileEditor, parseProfile } from "../src/features/profile/profileState";

const uid = "NFC-100";
const raw = { card: { uid, label: "Card" }, profile: { full_name: "Иван Иванов", mode: "standard",
  phone: "088 123 4567", email: "i@example.com", website: "www.example.com", social_links: { instagram: "https://instagram.com/user" } } };
const lead: PublicLead = { name: " Иван ", phone: "088 123 4567", email: " i@example.com ", message: " Здравей ", consent: true };

describe("public card contract and mode visibility", () => {
  it.each(["NFC-100", "123", "ab_cd", "Визитка 1"])("encodes valid identifier %s", value => {
    expect(isPublicCardUid(value)).toBe(true);
    expect(publicCardPath(value)).toBe("/public/cards/" + encodeURIComponent(value));
  });
  it.each([undefined, null, "", " ", ".", "..", "a/b", "a\\b", "a?b", "a#b", "a%2fb", "a\nb", "x".repeat(191)])("rejects invalid identifier %s", value => {
    expect(isPublicCardUid(value)).toBe(false);
  });
  it.each(["standard", "exchange", "connect", "jumplink"] as const)("recognizes %s", mode => expect(normalizeMode(mode)).toBe(mode));
  it("maps legacy direct to exchange", () => expect(normalizeMode("direct")).toBe("exchange"));
  it("keeps the legacy missing mode default", () => expect(normalizeMode(null)).toBe("standard"));
  it("rejects unknown mode", () => expect(() => normalizeMode("unknown")).toThrow());
  it("preserves all four disclosure modes", () => {
    expect(cardVisibility("standard", false)).toEqual({ exchangeLocked: false, contacts: true, social: true, qr: false, jumplink: false });
    expect(cardVisibility("exchange", false)).toEqual({ exchangeLocked: true, contacts: false, social: false, qr: false, jumplink: false });
    expect(cardVisibility("exchange", true)).toEqual({ exchangeLocked: false, contacts: true, social: true, qr: false, jumplink: false });
    expect(cardVisibility("connect", true)).toEqual({ exchangeLocked: false, contacts: false, social: true, qr: true, jumplink: false });
    expect(cardVisibility("jumplink", true)).toEqual({ exchangeLocked: false, contacts: false, social: false, qr: false, jumplink: true });
  });
  it("parses the actual card response without requiring an absent status field", () => expect(parsePublicCard(raw, uid).profile.full_name).toBe("Иван Иванов"));
  it("sanitizes optional legacy fields and rejects unsafe jumplink", () => {
    const { profile } = parsePublicCard({ ...raw, profile: { ...raw.profile, mode: "jumplink", jumplink_url: "javascript:alert(1)", phone: {}, social_links: { viber: 5, instagram: "https://instagram.com/user" }, avatar_position: -5, cover_position: 200 } }, uid);
    expect(profile.jumplink_url).toBeNull();
    expect(profile.phone).toBeNull();
    expect(profile.social_links).toEqual({ instagram: "https://instagram.com/user" });
    expect(profile.avatar_position).toBe(0);
    expect(profile.cover_position).toBe(100);
  });
  it.each([null, [], {}, { card: { uid: "other" }, profile: raw.profile }, { card: { uid }, profile: null }, { card: { uid }, profile: { full_name: 5 } }, { card: { uid }, profile: { ...raw.profile, mode: "unknown" } }])("rejects unverified card response %#", value => expect(() => parsePublicCard(value, uid)).toThrow());
});
describe("public lead validation", () => {
  it("trims fields and uses the existing API payload", () => expect(buildLeadPayload(lead)).toEqual({ name: "Иван", phone: "088 123 4567", email: "i@example.com", message: "Здравей" }));
  it("accepts truly optional fields", () => expect(buildLeadPayload({ ...lead, email: "", message: "" })).toEqual({ name: "Иван", phone: "088 123 4567", email: null, message: null }));
  it.each([{ name: "" }, { phone: "abc0881234567" }, { phone: "123" }, { email: "a@example.com?subject=x" }, { consent: false },
    { name: "x".repeat(256) }, { phone: "0" + " ".repeat(50) + "881234567" }, { email: "x".repeat(255) + "@example.com" }, { message: "x".repeat(1001) }])("rejects invalid submission %#", fields => expect(() => buildLeadPayload({ ...lead, ...fields })).toThrow());
});
describe("safe vCard export", () => {
  it("escapes structured TEXT and line breaks", () => expect(escapeVCardText("A;B,C\\D\r\nE\rF\nG")).toBe("A\\;B\\,C\\\\D\\nE\\nF\\nG"));
  it("keeps working phone, email and web exports", () => {
    const result = buildVCard(parsePublicCard(raw, uid).profile, uid);
    expect(result.filename).toBe("Иван Иванов.vcf");
    for (const line of ["BEGIN:VCARD", "VERSION:3.0", "N:Иванов;Иван;;;", "FN:Иван Иванов", "TEL;TYPE=CELL:0881234567", "EMAIL;TYPE=INTERNET:i@example.com", "URL:https://www.example.com", "END:VCARD"]) expect(result.content).toContain(line + "\r\n");
  });
  it("prevents property injection and unsafe filenames", () => {
    const profile = parsePublicCard({ ...raw, profile: { ...raw.profile, full_name: "A/B", company: "Name\r\nTEL:evil;X", bio: "line\nEND:VCARD", phone: "abc", email: "a@example.com?x=1", website: "javascript:alert(1)" } }, uid).profile;
    const { content, filename } = buildVCard(profile, uid);
    expect(filename).toBe("A_B.vcf");
    expect(content).toContain("ORG:Name\\nTEL:evil\\;X");
    expect(content).toContain("NOTE:line\\nEND:VCARD");
    expect(content).not.toContain("\r\nTEL:");
    expect(content).not.toContain("TEL;TYPE=CELL:");
    expect(content).not.toContain("EMAIL;TYPE=INTERNET:");
    expect(content).not.toContain("URL:");
  });
  it("folds UTF-8 lines to at most 75 bytes", () => {
    const profile = { ...parsePublicCard(raw, uid).profile, bio: "Б".repeat(100) };
    const { content } = buildVCard(profile, uid);
    for (const line of content.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(content.replace(/\r\n /g, "")).toContain("NOTE:" + profile.bio);
  });
});
describe("profile save regression", () => {
  const snapshot = () => createProfileEditor(parseProfile({ id: 2, user_id: 7, full_name: "Customer", is_public: true, mode: "standard", social_links: { unknown: "legacy" } }, 7));
  it("does not alter old social entries when saving unrelated text", () => expect(buildProfileUpdate(changeProfileField(snapshot(), "bio", "New"))).toEqual({ bio: "New" }));
  it("converts edited WhatsApp number and preserves legacy entries", () => expect(buildProfileUpdate(changeProfileSocial(snapshot(), "whatsapp", "0881234567"))).toEqual({ social_links: { unknown: "legacy", whatsapp: "https://wa.me/359881234567" } }));
  it("rejects unsafe social input rather than silently deleting it", () => expect(() => buildProfileUpdate(changeProfileSocial(snapshot(), "instagram", "javascript:alert(1)"))).toThrow());
});
