import { describe, expect, it } from "vitest";
import { isAllowedOrigin, parseClientOrigins } from "../src/config/corsOrigins.js";

describe("parseClientOrigins", () => {
  it("accepts several addresses and ignores spaces and trailing slashes", () => {
    const rules = parseClientOrigins(" https://indoq.vercel.app/ , http://localhost:3000 ");
    expect(rules.map((r) => r.source)).toEqual(["https://indoq.vercel.app", "http://localhost:3000"]);
    expect(isAllowedOrigin(rules, "https://indoq.vercel.app")).toBe(true);
    expect(isAllowedOrigin(rules, "http://localhost:3000")).toBe(true);
  });

  it("rejects a site that is not listed", () => {
    const rules = parseClientOrigins("https://indoq.vercel.app");
    expect(isAllowedOrigin(rules, "https://evil.example.com")).toBe(false);
    expect(isAllowedOrigin(rules, "http://indoq.vercel.app")).toBe(false);
  });

  it("lets a wildcard match a Vercel preview address", () => {
    const rules = parseClientOrigins("https://indoq-*.vercel.app");
    expect(isAllowedOrigin(rules, "https://indoq-git-feat-theme-techfbi.vercel.app")).toBe(true);
  });

  it("never lets the wildcard cross a dot, so other domains cannot sneak in", () => {
    const rules = parseClientOrigins("https://indoq-*.vercel.app");
    expect(isAllowedOrigin(rules, "https://indoq-x.evil.com.vercel.app")).toBe(false);
    expect(isAllowedOrigin(rules, "https://indoq-.vercel.app")).toBe(false);
  });

  it("treats letter case as the same address", () => {
    expect(isAllowedOrigin(parseClientOrigins("https://Indoq.vercel.app"), "https://indoq.vercel.app")).toBe(true);
  });
});
