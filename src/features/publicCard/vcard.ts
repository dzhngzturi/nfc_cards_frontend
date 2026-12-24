import { dialNumber, emailAddress, safeWebUrl } from "./links";
import type { PublicProfile } from "./state";

export function escapeVCardText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&")
    .split("").filter(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127).join("");
}

// vCard 3.0 folds long content lines without splitting UTF-8 characters.
function fold(line: string): string {
  const encoder = new TextEncoder();
  let output = "", bytes = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) { output += "\r\n "; bytes = 1; }
    output += character;
    bytes += length;
  }
  return output;
}

export function buildVCard(profile: PublicProfile, uid: string) {
  const fullName = profile.full_name.trim(), company = profile.company?.trim() || "";
  const parts = fullName.split(/\s+/).filter(Boolean);
  const first = parts.slice(0, -1).join(" ") || parts[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const e = escapeVCardText;
  const phone = dialNumber(profile.phone), email = emailAddress(profile.email), website = safeWebUrl(profile.website);
  const lines = [
    "BEGIN:VCARD", "VERSION:3.0", `N:${e(last)};${e(first)};;;`,
    `FN:${e(fullName || company || "Contact")}`,
    company && `ORG:${e(company)}`, profile.job_title && `TITLE:${e(profile.job_title)}`,
    phone && `TEL;TYPE=CELL:${phone}`, email && `EMAIL;TYPE=INTERNET:${e(email)}`,
    website && `URL:${website}`, profile.bio && `NOTE:${e(profile.bio)}`,
    "END:VCARD",
  ].filter((line): line is string => Boolean(line));
  const filename = (fullName || company || uid).replace(/[<>:"/\\|?*]/g, "_")
    .split("").filter(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127).join("")
    .slice(0, 100).replace(/[. ]+$/, "") || "contact";
  return { content: lines.map(fold).join("\r\n") + "\r\n", filename: `${filename}.vcf` };
}
