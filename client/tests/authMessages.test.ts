import { describe, expect, it } from "vitest";
import {
  ACCOUNT_EXISTS_MESSAGE,
  WRONG_CREDENTIALS_MESSAGE,
  authLinkErrorMessage,
} from "../src/lib/authMessages";

// These must never say whether an address has an account
describe("sign in and sign up messages", () => {
  it("cover both password and Google accounts", () => {
    expect(WRONG_CREDENTIALS_MESSAGE).toMatch(/Incorrect email or password/);
    expect(WRONG_CREDENTIALS_MESSAGE).toMatch(/Continue with Google/);
    expect(ACCOUNT_EXISTS_MESSAGE).toMatch(/Sign in instead/);
    expect(ACCOUNT_EXISTS_MESSAGE).toMatch(/Continue with Google/);
  });

  it("do not single out an unknown email", () => {
    expect(WRONG_CREDENTIALS_MESSAGE).not.toMatch(/No account/i);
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
