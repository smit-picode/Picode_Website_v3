"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * App-wide client providers.
 * - next-themes toggles `.dark` on <html> (and injects a no-flash script). Light by default,
 *   whatever the OS setting; the header toggle switches to dark and remembers it.
 * - `reducedMotion="user"` respects OS accessibility settings.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeProvider>
  );
}
