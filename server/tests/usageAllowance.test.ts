import { describe, expect, it } from "vitest";
import { formatTokens, formatWait } from "../src/services/usage/usageAllowance.js";

describe("formatWait", () => {
  it("rounds short waits up to whole minutes", () => {
    expect(formatWait(1)).toBe("in about 1 minute");
    expect(formatWait(20 * 60_000)).toBe("in about 20 minutes");
  });

  it("switches to hours from an hour on", () => {
    expect(formatWait(60 * 60_000)).toBe("in about 1 hour");
    expect(formatWait(5.4 * 60 * 60_000)).toBe("in about 5 hours");
  });
});

describe("formatTokens", () => {
  it("groups thousands", () => {
    expect(formatTokens(150000)).toBe("150,000");
    expect(formatTokens(999.6)).toBe("1,000");
  });
});
