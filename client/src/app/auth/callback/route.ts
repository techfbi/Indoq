import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

/*
  OAuth and email confirmation callback handler.
  Supabase redirects here after Google OAuth and email verification.
  Exchanges the code for a session then redirects to dashboard.
*/
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet) => {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  /*
    Code missing or exchange failed. When Supabase said why (Google sign
    in refused, link expired), pass its error parameters on so the login
    page can show a proper message. Otherwise send a generic one.
  */
  const reason = new URLSearchParams();
  for (const key of ["error", "error_code", "error_description"]) {
    const value = searchParams.get(key);
    if (value) reason.set(key, value);
  }
  if (!reason.has("error") && !reason.has("error_code")) {
    reason.set("error", "auth_callback_failed");
  }
  return NextResponse.redirect(`${origin}/login?${reason.toString()}`);
}