import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject } from "@/lib/db";
import { computeStats, getSpec, listSpecs } from "@/lib/specs";
import { getSnapshot } from "@/lib/watch/store";
import { watchStatus } from "@/lib/watch/start";
import { formatWatchTime } from "@/lib/watch/time";
import { AutoRefresh } from "@/components/auto-refresh";
import { DesignRefreshButton } from "@/components/design-refresh-button";
import { DesignSpecSwitcher } from "@/components/design-spec-switcher";
import { ChevronLeftGlyph } from "@/components/icons";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("en-US");

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chưa xong" },
  { key: "done", label: "Đã xong" },
] as const;

/**
 * `/projects/[id]/specs/[slug]` — faithful port of the `chi-ti-spec` design
 * mockup (`chi_ti_t_spec_008_phieu_dich_vu_task_manager.html`), painted with
 * the `du-an` tokens in `globals.css` (`.dark` flips them). Same recipe as
 * `/projects` and `/projects/[id]`: the page renders only the main column and
 * inherits the app-wide `AppShell` + `AppNav` rail from the root layout.
 *
 * Layout: breadcrumb + header (Back + mono slug `h1` + `N% · done/total` pill
 * + `DesignRefreshButton`); progress + auto-check strip (done/pending/total
 * pills · cycle/checked/changed mono line · full-width `role="progressbar"`);
 * filter tabs (`?status=`, anchor links so filtering deep-links and survives
 * Back); `lg:grid-cols-12` split — spec switcher (3 cols,
 * `DesignSpecSwitcher`) + phases (9 cols).
 *
 * Phases are native `<details>`/`<summary>` (the mockup's own pattern: one
 * expanded, the rest collapsed): each summary row carries the title, a
 * `done/total` pill (success at 100%, warning otherwise) and a 1.5px progress
 * bar. The badge always counts the phase's **full** task set; under the
 * "Chưa xong" filter the label flips to `pending/total` while the bar keeps
 * showing completed %. Task rows: check/clock glyph · mono task ID + tag
 * pills · title · notes list.
 *
 * `<AutoRefresh>` still polls `router.refresh()` on the watch job's interval;
 * `router.refresh()` reconciles the same tree position, so scroll and an
 * open `<details>` survive the tick.
 */
export default async function SpecPage({
  params,
  searchParams,
}: PageProps<"/projects/[id]/specs/[slug]">) {
  const { id, slug: rawSlug } = await params;
  const { status } = await searchParams;
  const slug = decodeURIComponent(rawSlug);
  const project = Number.isInteger(Number(id))
    ? getProject(Number(id))
    : undefined;
  if (!project) notFound();
  const spec = getSpec(project.path, slug);
  if (!spec) notFound();

  const filter = status === "done" || status === "pending" ? status : "all";
  const stats = computeStats(spec.phases.flatMap((p) => p.tasks));
  const job = watchStatus();
  const watched = getSnapshot(project.id, slug);
  const specs = listSpecs(project.path);

  const pct = stats.done / (stats.total || 1) * 100;
  const pctLabel = stats.total ? `${Math.round(pct * 10) / 10}%` : "0%";
  const base = `/projects/${project.id}/specs/${encodeURIComponent(slug)}`;

  const phases = spec.phases
    .map((phase) => ({
      phase,
      stats: computeStats(phase.tasks),
      tasks: phase.tasks.filter(
        (t) => filter === "all" || (filter === "done") === t.done,
      ),
    }))
    .filter((p) => p.tasks.length > 0);

  const counts = {
    all: stats.total,
    pending: stats.pending,
    done: stats.done,
  };

  return (
    <div className="min-h-full bg-surface-page text-ink font-sans antialiased">
      {/* Main Workspace (design: main) */}
      <main className="p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px]">
        <AutoRefresh intervalMs={job.intervalMs} enabled={job.enabled} />

        {/* Breadcrumb & Contextual Header */}
        <header className="flex flex-col gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 text-[13px] leading-5 text-ink-soft"
          >
            <Link href="/" className="hover:text-ink transition-colors duration-150 ease-out">
              Tổng quan
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/projects"
              className="hover:text-ink transition-colors duration-150 ease-out"
            >
              Dự án
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/projects/${project.id}`}
              className="hover:text-ink transition-colors duration-150 ease-out"
            >
              {project.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-code text-xs leading-[18px] text-ink">{slug}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Back to the project's spec list — a plain URL navigation, so it
                 always lands on `/projects/[id]` no matter where the user came
                 from (deep link, filter tab, auto-refresh). */}
              <Link
                href={`/projects/${project.id}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-card border border-outline-soft text-[13px] leading-[18px] font-semibold text-ink transition-colors duration-150 ease-out hover:bg-surface-low"
              >
                <ChevronLeftGlyph />
                Back
              </Link>
              <h1 className="font-code text-[22px] leading-7 font-bold text-ink">
                {slug}
              </h1>
              {stats.total > 0 && stats.pending > 0 && (
                <span
                  role="status"
                  className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tabular-nums"
                >
                  {pctLabel} · {nf.format(stats.done)}/{nf.format(stats.total)}
                </span>
              )}
              {stats.total > 0 && stats.pending === 0 && (
                <span
                  role="status"
                  className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tabular-nums"
                >
                  100% · {nf.format(stats.done)}/{nf.format(stats.total)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <DesignRefreshButton label="Làm mới" />
            </div>
          </div>
        </header>

        {/* Spec Progress + Auto-check Strip */}
        {spec.hasTasks && (
          <section
            aria-label="Trạng thái auto-check và tiến độ spec"
            className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tabular-nums">
                  Đã xong: {nf.format(stats.done)}
                </span>
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tabular-nums">
                  Chưa xong: {nf.format(stats.pending)}
                </span>
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tabular-nums">
                  Tổng: {nf.format(stats.total)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-code text-xs leading-[18px] text-ink-soft">
                <span>
                  {job.enabled
                    ? `Chu kỳ: ${Math.round(job.intervalMs / 1000)}s`
                    : "Chu kỳ: tắt"}
                </span>
                <span aria-hidden="true">·</span>
                <span>Kiểm tra: {formatWatchTime(watched?.last_checked_at ?? null)}</span>
                <span aria-hidden="true">·</span>
                <span className="text-primary">
                  Thay đổi: {formatWatchTime(watched?.last_changed_at ?? null)}
                </span>
              </div>
            </div>
            <div
              role="progressbar"
              aria-label={`Tiến độ ${slug}`}
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="w-full h-2.5 bg-surface-high rounded-sm overflow-hidden"
            >
              <div
                className={`h-full ${stats.total > 0 && stats.pending === 0 ? "bg-success-ink" : "bg-primary"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </section>
        )}

        {/* Filter Tabs — anchor links (`?status=`), so filtering deep-links,
           survives Back and stays server-rendered. */}
        {spec.hasTasks && (
          <div
            className="flex items-center gap-1 border-b border-outline-soft pb-2"
            role="tablist"
            aria-label="Lọc task theo trạng thái"
          >
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <Link
                  key={f.key}
                  role="tab"
                  aria-selected={active}
                  href={f.key === "all" ? base : `${base}?status=${f.key}`}
                  className={`px-4 py-1 rounded-sm text-[13px] leading-[18px] font-semibold transition-colors duration-150 ease-out ${
                    active
                      ? "bg-primary text-on-primary"
                      : "text-ink-soft hover:bg-surface-container"
                  }`}
                >
                  {f.label} ({nf.format(counts[f.key])})
                </Link>
              );
            })}
          </div>
        )}

        {/* Inner Split: Spec Switcher (3 cols) + Phases & Tasks (9 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <DesignSpecSwitcher
            projectId={project.id}
            projectName={project.name}
            currentSlug={slug}
            specs={specs}
          />

          {/* Right: Phases & Task List */}
          <section
            aria-label="Các Phase và Task"
            className="lg:col-span-9 flex flex-col gap-4"
          >
            {!spec.hasTasks ? (
              <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-2">
                <h2 className="font-display text-lg leading-6 font-semibold text-ink">
                  Spec này chưa có tasks.md
                </h2>
                <p className="text-sm leading-[22px] text-ink-soft">
                  Chạy tasks của Spec Kit trong thư mục dự án để sinh tasks.md,
                  rồi làm mới trang.
                </p>
              </article>
            ) : phases.length === 0 ? (
              <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-2">
                <h2 className="font-display text-lg leading-6 font-semibold text-ink">
                  Không có task nào khớp bộ lọc
                </h2>
                <p className="text-sm leading-[22px] text-ink-soft">
                  <Link href={base} className="text-primary underline">
                    Xem tất cả task
                  </Link>
                </p>
              </article>
            ) : (
              phases.map(({ phase, stats: phaseStats, tasks }, i) => {
                const phasePct = phaseStats.total
                  ? (phaseStats.done / phaseStats.total) * 100
                  : 0;
                const complete =
                  phaseStats.total > 0 && phaseStats.done === phaseStats.total;
                return (
                  <details
                    key={phase.title}
                    open={i === 0}
                    className="bg-surface-card border border-outline-soft rounded overflow-hidden group"
                  >
                    <summary className="px-6 py-4 bg-surface-low border-b border-outline-soft flex flex-col gap-2 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <div className="flex items-center justify-between gap-4">
                        <h2 className="font-display text-[15px] leading-[22px] font-semibold text-ink">
                          {phase.title}
                        </h2>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full font-code text-xs tabular-nums shrink-0 ${
                            complete
                              ? "bg-success-container text-on-success-container"
                              : "bg-warning-container text-on-warning-container"
                          }`}
                        >
                          {filter === "pending"
                            ? `${nf.format(phaseStats.pending)}/${nf.format(phaseStats.total)}`
                            : `${nf.format(phaseStats.done)}/${nf.format(phaseStats.total)}`}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Tiến độ ${phase.title}`}
                        aria-valuenow={Math.round(phasePct)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="w-full h-1.5 bg-surface-high rounded-sm overflow-hidden"
                      >
                        <div
                          className={`h-full ${complete ? "bg-success-ink" : "bg-primary"}`}
                          style={{ width: `${phasePct}%` }}
                        />
                      </div>
                    </summary>

                    <ul className="divide-y divide-outline-soft">
                      {tasks.map((t) => (
                        <li
                          key={t.id}
                          className="px-6 py-4 flex items-start gap-4"
                        >
                          <span
                            className={`mt-0.5 shrink-0 ${t.done ? "text-success-ink" : "text-ink-soft"}`}
                          >
                            <span className="sr-only">
                              {t.done ? "Đã xong" : "Chưa xong"}
                            </span>
                            <span aria-hidden="true">{t.done ? "✓" : "○"}</span>
                          </span>
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-code text-xs leading-[18px] font-bold text-ink-soft">
                                {t.id}
                              </span>
                              {t.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center px-1 rounded-sm bg-surface-container text-ink-soft border border-outline-soft font-code text-xs"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <p className="text-[13px] leading-5 text-ink text-pretty break-words">
                              {t.title}
                            </p>
                            {t.notes.length > 0 && (
                              <ul className="flex flex-col gap-1 mt-1">
                                {t.notes.map((n, j) => (
                                  <li
                                    key={j}
                                    className="text-[13px] leading-5 text-ink-soft break-words"
                                  >
                                    {n}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })
            )}
          </section>
        </div>
      </main>
    </div>
  );
}