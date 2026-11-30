"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AUTH_ERROR_KEYS } from "@/lib/authMessages";

/*
  When Google sign in fails early, Supabase sends the visitor to the
  site's home page with the reason in the URL (query string or hash),
  so they landed on the landing page with no message. This moves them
  to the login page with the same reason, where it is shown properly.
*/
const AuthErrorForwarder = () => {
  const router = useRouter();

  useEffect(() => {
    const found = new URLSearchParams();
    const sources = [
      new URLSearchParams(window.location.search),
      new URLSearchParams(window.location.hash.replace(/^#/, "")),
    ];

    for (const source of sources) {
      for (const key of AUTH_ERROR_KEYS) {
        const value = source.get(key);
        if (value && !found.has(key)) found.set(key, value);
      }
    }

    if (found.has("error") || found.has("error_code")) {
      router.replace(`/login?${found.toString()}`);
    }
  }, [router]);

  return null;
};

export default AuthErrorForwarder;
