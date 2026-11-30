import { describe, expect, it } from "vitest";
import { statusFromUsers } from "../src/services/auth/emailStatus.js";

const user = (email: string, providers: string[], confirmed = true) => ({
  email,
  email_confirmed_at: confirmed ? "2026-11-01T00:00:00Z" : null,
  app_metadata: { providers },
});

describe("statusFromUsers", () => {
  it("reports an unknown address as not registered", () => {
    expect(statusFromUsers("a@x.com", [])).toEqual({ registered: false, methods: [], confirmed: false });
  });

  it("matches the exact address, not a partial search hit", () => {
    const users = [user("anna@x.com", ["email"]), user("ann@x.com", ["google"])];
    expect(statusFromUsers("ANN@x.com ", users).methods).toEqual(["google"]);
  });

  it("names Supabase's email provider as password", () => {
    expect(statusFromUsers("a@x.com", [user("a@x.com", ["email"])]).methods).toEqual(["password"]);
  });

  it("lists both methods for a linked account", () => {
    expect(statusFromUsers("a@x.com", [user("a@x.com", ["google", "email"])]).methods).toEqual(["google", "password"]);
  });

  it("reports an unconfirmed password account", () => {
    expect(statusFromUsers("a@x.com", [user("a@x.com", ["email"], false)]).confirmed).toBe(false);
  });
});
