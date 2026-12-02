/*
  The messages the sign in and sign up pages show. Kept apart from the
  pages so the wording is in one place and easy to test.
*/
/*
  Neither message says whether an email has an account. Asking the
  server let anyone check any address, so both cover every case and
  point to the right next step instead.
*/

// A password sign in Supabase rejected as "Invalid login credentials"
export const WRONG_CREDENTIALS_MESSAGE =
  "Incorrect email or password. If you signed up with Google, use Continue with Google above.";

/*
  Sign up with an address that already has a confirmed account. Supabase
  answers with a user that has no identities and sends no email, so
  without this the page claimed a link was on its way.
*/
export const ACCOUNT_EXISTS_MESSAGE =
  "An account with this email already exists. Sign in instead, or use Continue with Google if that is how you signed up.";

/*
  Supabase sends sign in failures back as URL parameters (error,
  error_code, error_description), from Google sign in and from email
  links. Returns the message to show, or null when there is no error.
*/
export const authLinkErrorMessage = (params: URLSearchParams): string | null => {
  const error = params.get("error");
  const code = params.get("error_code") ?? "";
  const description = params.get("error_description") ?? "";
  if (!error && !code) return null;

  const text = `${code} ${description}`.toLowerCase();

  if (error === "auth_callback_failed") {
    return "We could not finish signing you in. Please try again.";
  }
  if (code === "otp_expired" || text.includes("expired")) {
    return "This link has expired or was already used. Request a new one and try again.";
  }
  if (text.includes("unverified") || text.includes("not confirmed") || code === "email_not_confirmed") {
    return "This email was registered with a password and has not been confirmed yet. Open the confirmation link we emailed you, then sign in.";
  }
  if (code === "identity_already_exists" || text.includes("already linked")) {
    return "This Google account is already linked to a different account. Sign in with that account instead.";
  }
  if (error === "access_denied") {
    return "Google sign in was cancelled. Try again when you are ready.";
  }
  return description ? `Sign in failed: ${description}` : "Sign in failed. Please try again.";
};

// The error parameters Supabase may send, in the query string or the hash
export const AUTH_ERROR_KEYS = ["error", "error_code", "error_description"] as const;
