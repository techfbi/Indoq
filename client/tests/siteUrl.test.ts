import { afterEach, describe, expect, it, vi } from "vitest";

// brand reads the environment when it loads, so each case loads it fresh
const load = async (env: Record<string, string | undefined>) => {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value as string);
  const { brand } = await import("../src/config/brand");
  const { default: robots } = await import("../src/app/robots");
  return { url: brand.url, robots: robots() };
};

describe("site address", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses NEXT_PUBLIC_APP_URL when set, without a trailing slash", async () => {
    const { url } = await load({
      NEXT_PUBLIC_APP_URL: "https://indoq.com/",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "indoq.vercel.app",
    });
    expect(url).toBe("https://indoq.com");
  });

  it("falls back to the Vercel production domain", async () => {
    const { url, robots } = await load({
      NEXT_PUBLIC_APP_URL: "",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "indoq.vercel.app",
    });
    expect(url).toBe("https://indoq.vercel.app");
    expect(robots.sitemap).toBe("https://indoq.vercel.app/sitemap.xml");
  });

  it("falls back to localhost with nothing set", async () => {
    const { url } = await load({
      NEXT_PUBLIC_APP_URL: "",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "",
    });
    expect(url).toBe("http://localhost:3000");
  });

  it("keeps the app pages out of search results", async () => {
    const { robots } = await load({ NEXT_PUBLIC_APP_URL: "https://indoq.com" });
    expect(robots.rules).toMatchObject({ disallow: ["/dashboard", "/workspace"] });
  });
});
