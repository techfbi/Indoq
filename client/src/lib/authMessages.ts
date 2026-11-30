/*
  The messages the sign in and sign up pages show. Kept apart from the
  pages so the wording is in one place and easy to test.
*/
export type SignInMethod = "password" | "google";

// Mirrors POST /api/auth/email-status on the server
export interface EmailStatus {
  registered: boolean;
  methods: SignInMethod[];
  confirmed: boolean;
}

const usesGoogleOnly = (status: EmailStatus) =>
  status.methods.includes("google") && !status.methods.includes("password");

/*
  For a password sign in that Supabase rejected as "Invalid login
  credentials". null status means the lookup was unavailable.
*/
export const passwordSignInMessage = (status: EmailStatus | null): string => {
  if (!status) return "Incorrect email or password.";
  if (!status.registered) {
    return "No account uses this email. Check the spelling, or create an account.";
  }
  if (usesGoogleOnly(status)) {
    return "This email signs in with Google. Use Continue with Google above.";
  }
  return "Incorrect password. Try again, or use Forgot password to reset it.";
};

/*
  For sign up. Returns the message to show when the email already has
  an account, or null when sign up should go ahead. An unconfirmed
  password account goes ahead, because Supabase then sends a fresh
  confirmation link.
*/
export const existingAccountMessage = (status: EmailStatus): string | null => {
  if (!status.registered) return null;
  if (usesGoogleOnly(status)) {
    return "This email is already registered with Google. Use Continue with Google to sign in.";
  }
  if (status.methods.includes("password") && !status.confirmed) return null;
  return "An account with this email already exists. Sign in instead.";
};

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
