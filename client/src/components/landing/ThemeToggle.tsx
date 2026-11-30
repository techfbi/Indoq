"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useResolvedTheme } from "@/hooks/useResolvedTheme";
import { useUIStore } from "@/store/ui.store";

// True only in the browser after hydration, false during the server render
const useMounted = () =>
  useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

/*
  Switches between light and dark. Saves the same preference as the
  theme control in the app sidebar, so the landing and the app always
  match. The icon is drawn only after mount because the saved choice
  is not known during the server render.
*/
const ThemeToggle = () => {
  const mounted = useMounted();
  const resolved = useResolvedTheme();
  const setTheme = useUIStore((s) => s.setTheme);
  const next = resolved === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={mounted ? `Switch to ${next} theme` : "Switch theme"}
      title={mounted ? `Switch to ${next} theme` : "Switch theme"}
      className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
    >
      <AnimatePresence mode="wait" initial={false}>
        {mounted && (
          <motion.span
            key={resolved}
            initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
            transition={{ duration: 0.18 }}
            className="flex"
          >
            {resolved === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
};

export default ThemeToggle;
