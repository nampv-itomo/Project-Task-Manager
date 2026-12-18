"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { Divider } from "@astryxdesign/core/Divider";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { HStack } from "@astryxdesign/core/HStack";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandIcon, DashboardIcon, BellIcon, FolderIcon } from "@/components/icons";
import { formatWatchClock } from "@/lib/watch/time";

const STORAGE_KEY = "sidebar-collapsed";
const CHANGE_EVENT = "sidebar-collapsed-change";

/** Server-supplied numbers the design shows beside the menu labels. */
export type NavCounts = { projects: number; notifications: number };

/** Watch-job state for the sidebar footer (design: auto-check status). */
export type NavAutoCheck = {
  enabled: boolean;
  intervalMs: number;
  lastCheckedAt: string | null;
};

export const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", Icon: DashboardIcon, countKey: null },
  { href: "/projects", label: "Dự án", Icon: FolderIcon, countKey: "projects" },
  {
    href: "/notifications",
    label: "Lịch sử thông báo",
    Icon: BellIcon,
    countKey: "notifications",
  },
] as const;

function subscribeCollapsed(onChange: () => void) {
  document.addEventListener(CHANGE_EVENT, onChange);
  return () => document.removeEventListener(CHANGE_EVENT, onChange);
}

function isCollapsed() {
  return document.documentElement.dataset.sidebarCollapsed === "1";
}

/**
 * The app's left navigation: Astryx `SideNav` inside `AppShell`'s sideNav slot.
 * Collapsed state still lives on `<html>` (not in React state) so the pre-paint
 * script in `layout.tsx` can restore it from `localStorage` before first paint —
 * no flash, no hydration mismatch. React mirrors the value through
 * `useSyncExternalStore` (server snapshot `false`) only so `SideNav` can render
 * its rail/label width and `aria-expanded` correctly after hydration.
 * Below `AppShell`'s mobile breakpoint the same items move into the drawer that
 * `AppShell` builds from the nav slots (focus-trapped, focus returned to the
 * toggle) — no hand-rolled drawer here any more.
 *
 * Counts and the auto-check footer come from the server (`layout.tsx`) as plain
 * props — serialisable, no client fetching.
 */
export function AppNav({
  counts,
  autoCheck,
}: {
  counts?: NavCounts;
  autoCheck?: NavAutoCheck;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribeCollapsed, isCollapsed, () => false);

  function onCollapsedChange(next: boolean) {
    document.documentElement.dataset.sidebarCollapsed = next ? "1" : "0";
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // storage disabled (private mode): collapse still works for this visit
    }
    document.dispatchEvent(new Event(CHANGE_EVENT));
  }

  function isActive(href: string) {
    return href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  const intervalSec = autoCheck ? Math.round(autoCheck.intervalMs / 1000) : 0;

  return (
    <SideNav
      aria-label="Thanh menu"
      // `du-an` design: the rail is a fixed 256px column (mockup `lg:w-64`),
      // not a drag-resizable one — `resizable={false}` drops the resize handle.
      resizable={false}
      header={
        <SideNavHeading
          icon={<BrandIcon />}
          heading="Task Manager"
          subheading="Spec Kit v2"
          headingHref="/"
          headerEndContent={<ThemeToggle />}
        />
      }
      // `headerEndContent` is hidden when the rail collapses, so the switch
      // falls back to the footer icon bar — otherwise the theme could not be
      // changed from a collapsed sidebar.
      footerIcons={collapsed ? <ThemeToggle /> : undefined}
      // The footer is a wide text block: it only makes sense in the expanded
      // rail, so the collapsed 64px rail drops it (the icon bar keeps the
      // theme switch).
      footer={
        autoCheck && !collapsed ? (
          <Stack gap={1}>
            <Divider />
            <HStack gap={1} hAlign="between">
              <HStack gap={1}>
                <StatusDot
                  variant={autoCheck.enabled ? "success" : "neutral"}
                  label={
                    autoCheck.enabled
                      ? `Auto-check đang hoạt động, chu kỳ ${intervalSec} giây`
                      : "Auto-check đang tắt"
                  }
                />
                <Text type="label" size="sm">
                  {autoCheck.enabled ? `Auto-check · ${intervalSec}s` : "Auto-check · tắt"}
                </Text>
              </HStack>
              <Text type="code" color="secondary" hasTabularNumbers>
                {formatWatchClock(autoCheck.lastCheckedAt)}
              </Text>
            </HStack>
            <Text type="supporting" color="secondary">
              Đồng bộ tự động từ thư mục <Text type="code" size="sm">specs/</Text> trên máy.
            </Text>
          </Stack>
        ) : undefined
      }
      collapsible={{
        isCollapsed: collapsed,
        onCollapsedChange,
        hasButton: true,
        buttonLabel: collapsed ? "Mở thanh menu" : "Thu gọn thanh menu",
      }}
    >
      <SideNavSection title="Điều hướng" isHeaderHidden>
        {NAV_ITEMS.map(({ href, label, Icon, countKey }) => (
          <SideNavItem
            key={href}
            label={label}
            href={href}
            as={Link}
            isSelected={isActive(href)}
            icon={<Icon />}
            endContent={
              countKey && counts ? (
                <Text type="code" color="secondary" hasTabularNumbers>
                  {counts[countKey]}
                </Text>
              ) : undefined
            }
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}