import { describe, expect, it } from "vitest";
import {
  authLinkErrorMessage,
  existingAccountMessage,
  passwordSignInMessage,
  type EmailStatus,
} from "../src/lib/authMessages";

const status = (methods: EmailStatus["methods"], confirmed = true): EmailStatus => ({
  registered: methods.length > 0,
  methods,
  confirmed,
});

describe("passwordSignInMessage", () => {
  it("falls back to the generic message when the lookup failed", () => {
    expect(passwordSignInMessage(null)).toBe("Incorrect email or password.");
  });
  it("says when no account uses the email", () => {
    expect(passwordSignInMessage(status([]))).toMatch(/No account uses this email/);
  });
  it("points a Google only account to Google", () => {
    expect(passwordSignInMessage(status(["google"]))).toMatch(/signs in with Google/);
  });
  it("calls it a wrong password for a password account", () => {
    expect(passwordSignInMessage(status(["password"]))).toMatch(/Incorrect password/);
    expect(passwordSignInMessage(status(["google", "password"]))).toMatch(/Incorrect password/);
  });
});

describe("existingAccountMessage", () => {
  it("lets a new email sign up", () => {
    expect(existingAccountMessage(status([]))).toBeNull();
  });
  it("points a Google account to Google instead of a silent fake email", () => {
    expect(existingAccountMessage(status(["google"]))).toMatch(/registered with Google/);
  });
  it("sends a confirmed password account to sign in", () => {
    expect(existingAccountMessage(status(["password"]))).toMatch(/Sign in instead/);
  });
  it("lets an unconfirmed password account continue so a new link is sent", () => {
    expect(existingAccountMessage(status(["password"], false))).toBeNull();
  });
});

describe("authLinkErrorMessage", () => {
  const msg = (query: string) => authLinkErrorMessage(new URLSearchParams(query));

  it("returns null without error parameters", () => {
    expect(msg("next=/dashboard")).toBeNull();
  });
  it("explains a cancelled Google sign in", () => {
    expect(msg("error=access_denied&error_description=The+user+denied")).toMatch(/cancelled/);
  });
  it("explains an expired email link before treating it as cancelled", () => {
    expect(msg("error=access_denied&error_code=otp_expired")).toMatch(/expired/);
  });
  it("explains an unconfirmed password account", () => {
    expect(msg("error=server_error&error_description=Unverified+email+with+existing+account")).toMatch(/not been confirmed/);
  });
  it("explains a Google account linked elsewhere", () => {
    expect(msg("error=x&error_code=identity_already_exists")).toMatch(/already linked/);
  });
  it("shows Supabase's own words for anything else", () => {
    expect(msg("error=server_error&error_description=Something+odd")).toBe("Sign in failed: Something odd");
  });
  it("handles the callback's generic failure", () => {
    expect(msg("error=auth_callback_failed")).toMatch(/could not finish/);
  });
});
