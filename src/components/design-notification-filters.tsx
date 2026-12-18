"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** The design's three filter chips (`Tất cả` / `Spec hoàn thành` / `Task hoàn thành`). */
export const NOTIFICATION_KINDS = [
  { value: "", label: "Tất cả" },
  { value: "spec_completed", label: "Spec hoàn thành" },
  { value: "tasks_done", label: "Task hoàn thành" },
] as const;

/**
 * Filter strip of the `lich-su-thong-bao` design page.
 *
 * Client-side only because the chips navigate: every chip is a plain `<Link>`
 * (`?kind=`), so the filter deep-links, survives Back and the page stays a
 * Server Component. `page` is always dropped — a page number means nothing at a
 * different result set — while the picked `?size=` rides along.
 */
export function DesignNotificationFilters({ size }: { size: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const active = params.get("kind") ?? "";

  const hrefFor = (value: string) => {
    const query = new URLSearchParams();
    if (value) query.set("kind", value);
    if (size !== 20) query.set("size", String(size));
    const qs = query.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  return (
    <div className="flex flex-wrap items-center gap-1">
      {NOTIFICATION_KINDS.map((kind) => {
        const isActive = kind.value === active;
        return (
          <Link
            key={kind.value || "all"}
            href={hrefFor(kind.value)}
            scroll={false}
            aria-current={isActive ? "true" : undefined}
            className={
              isActive
                ? "px-4 py-1 rounded-sm bg-primary text-on-primary text-[13px] leading-[18px] font-semibold tracking-[0.1px]"
                : "px-4 py-1 rounded-sm bg-surface-card text-ink-soft border border-outline-soft text-[13px] leading-[18px] font-semibold tracking-[0.1px] hover:bg-surface-low"
            }
          >
            {kind.label}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * `Số bản ghi / trang` picker of the design page footer — the design mockup has
 * no such control, but the app's `?size=` contract (10/20/50/100) stays, so it
 * is kept as a token-styled native `<select>` instead of the Astryx `Selector`.
 */
export function DesignNotificationPageSize({
  size,
  options,
}: {
  size: number;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const kind = params.get("kind") ?? "";
  return (
    <label className="inline-flex items-center gap-2 text-[13px] leading-5 text-ink-soft">
      Số bản ghi
      <select
        value={String(size)}
        onChange={(event) => {
          const next = event.target.value;
          if (!next || next === String(size)) return;
          // Picking a size drops `page` (the old page number means nothing at a
          // new size) but keeps the active `kind` filter.
          const query = new URLSearchParams({ size: next });
          if (kind) query.set("kind", kind);
          router.push(`/notifications?${query.toString()}`);
        }}
        className="px-2 py-1 rounded-sm bg-surface-card text-ink border border-outline-soft font-code text-xs tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}