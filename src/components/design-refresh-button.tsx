"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RefreshIcon } from "@/components/icons";

/**
 * The `du-an` design's header button (`Quét lại tất cả`): the mockup's
 * secondary button painted with the design tokens, refreshing the page through
 * `router.refresh()` (same pattern as the Astryx `RefreshButton`).
 */
export function DesignRefreshButton({ label = "Làm mới" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-surface-card text-ink border border-outline-soft text-[13px] leading-[18px] font-semibold transition-colors duration-150 ease-out hover:bg-surface-low hover:border-outline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
    >
      <span className="text-primary">
        <RefreshIcon />
      </span>
      {pending ? "Đang quét…" : label}
    </button>
  );
}