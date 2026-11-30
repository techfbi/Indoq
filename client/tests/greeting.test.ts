import { describe, expect, it } from "vitest";
import { buildGreeting, isNewAccount } from "../src/lib/greeting";

const at = (hour: number) => ({ firstName: "Femi", hour, isNew: false, workspaceCount: 2 });

describe("buildGreeting", () => {
  it("follows the visitor's clock", () => {
    expect(buildGreeting(at(8)).title).toBe("Good morning, Femi");
    expect(buildGreeting(at(13)).title).toBe("Good afternoon, Femi");
    expect(buildGreeting(at(19)).title).toBe("Good evening, Femi");
    expect(buildGreeting(at(23)).title).toBe("Working late, Femi?");
    expect(buildGreeting(at(3)).title).toBe("Working late, Femi?");
  });

  it("never says welcome back to a new account", () => {
    const greeting = buildGreeting({ firstName: "Femi", hour: 10, isNew: true, workspaceCount: 0 });
    expect(greeting.title).toBe("Welcome to Indoq, Femi");
    expect(greeting.title).not.toMatch(/back/i);
    expect(greeting.subtitle).toMatch(/first workspace/);
  });

  it("works without a name", () => {
    expect(buildGreeting({ hour: 9, isNew: false, workspaceCount: 1 }).title).toBe("Good morning");
    expect(buildGreeting({ hour: 9, isNew: true, workspaceCount: 0 }).title).toBe("Welcome to Indoq");
  });

  it("nudges a returning user with no workspaces", () => {
    expect(buildGreeting({ ...at(9), workspaceCount: 0 }).subtitle).toMatch(/Start a workspace/);
  });
});

describe("isNewAccount", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  it("treats the first day as new", () => {
    expect(isNewAccount("2026-11-30T02:00:00Z", now)).toBe(true);
  });
  it("treats older accounts as returning", () => {
    expect(isNewAccount("2026-11-20T12:00:00Z", now)).toBe(false);
  });
  it("treats a missing date as returning", () => {
    expect(isNewAccount(undefined, now)).toBe(false);
  });
});
