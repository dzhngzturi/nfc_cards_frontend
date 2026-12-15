import { afterEach, describe, expect, it } from "vitest";
import api from "../src/api/client";
import { resolveAssetUrl } from "../src/utils/assetUrl";

const originalBase = api.defaults.baseURL;
afterEach(() => { api.defaults.baseURL = originalBase; });

describe("resolveAssetUrl", () => {
  it.each([
    ["/storage/products/card.webp", "http://localhost:8000/storage/products/card.webp"],
    ["storage/site-media/videos/demo.mp4", "http://localhost:8000/storage/site-media/videos/demo.mp4"],
    ["avatars/avatar.jpg", "http://localhost:8000/storage/avatars/avatar.jpg"],
    ["covers/cover.jpg", "http://localhost:8000/storage/covers/cover.jpg"],
    ["/digital-card/hero.webp", "/digital-card/hero.webp"],
    ["https://cdn.example.com/storage/card.webp", "https://cdn.example.com/storage/card.webp"],
    ["//cdn.example.com/card.webp", "//cdn.example.com/card.webp"],
    ["blob:preview", "blob:preview"],
    ["data:image/png;base64,abc", "data:image/png;base64,abc"],
    ["", ""], [null, ""], [undefined, ""],
  ])("resolves %s", (input, expected) => {
    api.defaults.baseURL = "http://localhost:8000/api/";
    expect(resolveAssetUrl(input)).toBe(expected);
  });

  it.each([
    "/storage/categories/category.png",
    "/storage/products/variant-back.webp",
    "/storage/site-media/images/section.webp",
    "/storage/site-media/videos/section.mp4",
  ])("resolves catalog and CMS media %s without changing stored values", (path) => {
    const record = { image_url: path };
    api.defaults.baseURL = "https://api.example.com/api";
    expect(resolveAssetUrl(record.image_url)).toBe(`https://api.example.com${path}`);
    expect(record.image_url).toBe(path);
  });

  it.each(["/storage/uploads/tmp/logo.png", "/storage/orders/42/logos/logo.webp"])("resolves order media %s", (path) => {
    api.defaults.baseURL = "https://api.example.com/api";
    expect(resolveAssetUrl(path)).toBe(`https://api.example.com${path}`);
  });

  it("uses the current backend base", () => {
    api.defaults.baseURL = "https://api.example.com/api";
    expect(resolveAssetUrl("/storage/a.png")).toBe("https://api.example.com/storage/a.png");
  });

  it("supports same-origin API", () => {
    api.defaults.baseURL = "/api";
    expect(resolveAssetUrl("/storage/a.png")).toBe("/storage/a.png");
  });
});
