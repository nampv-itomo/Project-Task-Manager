import Link from "next/link";
import type { SpecSummary } from "@/lib/specs";

/**
 * Left-hand spec switcher for the `chi-ti-spec` design page
 * (`/projects/[id]/specs/[slug]`): the mockup's 3-column card listing every
 * spec của project, painted with the `du-an` tokens in `globals.css`
 * (raw Tailwind utilities — deliberate escape hatch, same recipe as
 * `/projects/[id]`). The current spec is the `aria-current="page"` row
 * (`bg-surface-variant` + bold primary slug).
 *
 * Server Component: only serializable props, no fetching of its own — the
 * route already read `listSpecs()`.
 */
export function DesignSpecSwitcher({
  projectId,
  projectName,
  currentSlug,
  specs,
}: {
  projectId: number;
  projectName: string;
  currentSlug: string;
  specs: SpecSummary[];
}) {
  return (
    <aside
      aria-label={`Danh sách Spec trong ${projectName}`}
      className="lg:col-span-3 bg-surface-card border border-outline-soft rounded p-4 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between px-2 py-1">
        <span className="font-display text-[15px] leading-[22px] font-semibold text-ink">
          {projectName} · Specs
        </span>
        <span className="font-code text-xs leading-[18px] text-ink-soft tabular-nums">
          {specs.length}
        </span>
      </div>
      <nav className="flex flex-col gap-1 font-code text-xs leading-[18px]">
        {specs.length === 0 ? (
          <span className="px-2 py-1 text-ink-soft">Chưa có spec nào</span>
        ) : (
          specs.map((s) => (
            <Link
              key={s.slug}
              href={`/projects/${projectId}/specs/${encodeURIComponent(s.slug)}`}
              aria-current={s.slug === currentSlug ? "page" : undefined}
              className={`px-2 py-1 rounded-sm truncate transition-colors duration-150 ease-out ${
                s.slug === currentSlug
                  ? "bg-surface-variant text-primary font-bold"
                  : "text-ink-soft hover:bg-surface-low"
              }`}
            >
              {s.slug}
            </Link>
          ))
        )}
      </nav>
    </aside>
  );
}