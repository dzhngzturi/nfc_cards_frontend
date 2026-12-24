/** Only same-base, unambiguous relative API paths may carry credentials. */
export function getApiRequestPath(
  url: string | undefined,
  requestBase: string | undefined,
  configuredBase: string | undefined,
): string | null {
  if (requestBase !== configuredBase || !url?.startsWith("/") ||
      url.startsWith("//") || url.includes("\\") ||
      Array.from(url).some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return null;
  const path = url.split(/[?#]/)[0];
  if (/%2f|%5c/i.test(path) ||
      path.split("/").some(segment => /^(?:\.|%2e){1,2}$/i.test(segment))) return null;
  return path.replace(/\/+$/, "");
}
