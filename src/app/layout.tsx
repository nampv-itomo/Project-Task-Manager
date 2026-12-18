import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Geist, Geist_Mono, Space_Grotesk, Space_Mono } from "next/font/google";
import { THEME_COOKIE_KEY, themeInitScript, type ThemeMode } from "@/lib/theme-mode";
import { countNotifications, countProjects, lastWatchCheck } from "@/lib/db";
import { watchStatus } from "@/lib/watch/start";
import { AppShell } from "@astryxdesign/core/AppShell";
import { AppNav } from "@/components/app-nav";
import "./globals.css";
import { Providers } from "./providers";

// The `du-an` design faces (Space Grotesk headings, Space Mono code) and the
// Geist defaults are loaded app-wide, so both the Astryx shell routes and the
// design-painted `/projects` page can use them.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
});

/**
 * The light/dark mode the server renders `Theme` with — the `theme` cookie is
 * the only mode a server can see (`localStorage` never reaches it). Seeding it
 * matters because of what `useSyncExternalStore` does during hydration: the
 * snapshot it is given for SSR is also the one used for the client's first
 * pass, so `Theme` and the toggle must render from *this* value to agree with
 * the markup already on screen; the store's real value lands on the next pass.
 * Reading `cookies()` opts the route into dynamic rendering, which every page
 * here already chose with `export const dynamic = "force-dynamic"`.
 */
async function seedThemeMode(): Promise<ThemeMode | undefined> {
  try {
    const value = (await cookies()).get(THEME_COOKIE_KEY)?.value;
    return value === "light" || value === "dark" ? value : undefined;
  } catch {
    // no request cookies to read (build-time prerender): follow the preference
    return undefined;
  }
}

// Seeds the collapsed rail state so `AppNav`'s external store reads the right
// value as soon as it hydrates (see `src/components/app-nav.tsx`).
const sidebarInitScript = `try{if(localStorage.getItem("sidebar-collapsed")==="1")document.documentElement.dataset.sidebarCollapsed="1"}catch(e){}`;

/**
 * Root layout — the app-wide shell every route shares: `<html>` (fonts,
 * `lang="vi"`), the pre-paint theme + sidebar scripts and `Providers` (Astryx
 * `Theme` + `LinkProvider`). The one sidebar of the whole app lives here:
 * `AppShell` (skip link + mobile drawer) with `AppNav` in its `sideNav` slot,
 * painted per the `du-an` design. Routes only supply their own content —
 * there is no second, per-page rail anywhere.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const initialMode = await seedThemeMode();
  const watch = watchStatus();
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${spaceMono.variable}`}
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />
        <Providers initialMode={initialMode}>
          <AppShell
            height="fill"
            contentPadding={0}
            sideNav={
              <AppNav
                counts={{ projects: countProjects(), notifications: countNotifications() }}
                autoCheck={{
                  enabled: watch.enabled,
                  intervalMs: watch.intervalMs,
                  lastCheckedAt: lastWatchCheck(),
                }}
              />
            }
          >
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}