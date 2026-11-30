import { env } from "../../config/env.js";
import { logger } from "../../utils/logger.js";

/*
  Tells the sign in and sign up pages how an email is registered, so
  they can say "use Continue with Google" instead of Supabase's vague
  "Invalid login credentials", or explain why no confirmation email
  arrived (Supabase pretends to send one for an existing address).

  This reveals whether an address has an account. That is the price of
  helpful messages, so the route is rate limited per IP address and
  returns nothing beyond the sign in methods.
*/
export type SignInMethod = "password" | "google";

export interface EmailStatus {
  registered: boolean;
  methods: SignInMethod[];
  // False while a password account has not opened its confirmation link
  confirmed: boolean;
}

interface AdminUser {
  email?: string;
  email_confirmed_at?: string | null;
  app_metadata?: { providers?: string[]; provider?: string };
}

// Supabase calls a password account the "email" provider
const toMethods = (providers: string[]): SignInMethod[] => {
  const methods = new Set<SignInMethod>();
  for (const provider of providers) {
    if (provider === "email") methods.add("password");
    if (provider === "google") methods.add("google");
  }
  return [...methods].sort();
};

// Picks the exact address out of the admin search results, which match partially
export const statusFromUsers = (email: string, users: AdminUser[]): EmailStatus => {
  const target = email.trim().toLowerCase();
  const user = users.find((u) => u.email?.toLowerCase() === target);
  if (!user) return { registered: false, methods: [], confirmed: false };

  const providers =
    user.app_metadata?.providers ??
    (user.app_metadata?.provider ? [user.app_metadata.provider] : []);

  return {
    registered: true,
    methods: toMethods(providers),
    confirmed: Boolean(user.email_confirmed_at),
  };
};

/*
  Uses the Supabase admin users search. supabase-js has no email lookup,
  so the auth admin endpoint is called directly with the service key.
*/
export const getEmailStatus = async (email: string): Promise<EmailStatus> => {
  const url = new URL("/auth/v1/admin/users", env.SUPABASE_URL);
  url.searchParams.set("filter", email.trim());
  url.searchParams.set("per_page", "50");

  const res = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    logger.error("Email status lookup failed", { status: res.status });
    throw new Error("Email lookup failed");
  }

  const body = (await res.json()) as { users?: AdminUser[] };
  return statusFromUsers(email, body.users ?? []);
};
