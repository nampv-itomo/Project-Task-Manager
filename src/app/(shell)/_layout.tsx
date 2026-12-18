import type { Metadata, Viewport } from "next";
import { AppShell } from "@astryxdesign/core/AppShell";
import { countNotifications, countProjects, lastWatchCheck } from "@/lib/db";
import { watchStatus } from "@/lib/watch/start";
import { AppNav } from "@/components/app-nav";

export const metadata: Metadata = {
  title: "Project Task Manager",
  description: "Theo dõi task Spec Kit của các dự án local",
};

// `viewport-fit=cover` lets AppShell draw under the phone status bar and keep
// its header items + the end of the content inside the device safe area.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Seeds the collapsed rail state so `AppNav`'s external store reads the right
// value as soon as it hydrates (see `src/components/app-nav.tsx`).
const sidebarInitScript = `try{if(localStorage.getItem("sidebar-collapsed")==="1")document.documentElement.dataset.sidebarCollapsed="1"}catch(e){}`;

/**
 * Shell = `AppShell` (skip link + `<main>` landmark + mobile nav drawer are
 * built in) with `AppNav` in the `sideNav` slot. `height="fill"` makes the
 * shell 100dvh with independent scroll containers, so `/projects/[id]` can be
 * a fixed-height dashboard without a hand-rolled `--content-h` measurement.
 * `contentPadding` stays 0: every page pads its own region (token `padding`
 * prop), which is what let the old `md:px-[100px]` shell padding go away.
 */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  const watch = watchStatus();
  return (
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
  );
}
