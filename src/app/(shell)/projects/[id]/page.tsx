import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject } from "@/lib/db";
import { listSpecs, sumStats } from "@/lib/specs";
import { projectSnapshots, recentNotifications } from "@/lib/watch/store";
import { watchStatus } from "@/lib/watch/start";
import { formatWatchTime } from "@/lib/watch/time";
import { DesignRefreshButton } from "@/components/design-refresh-button";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("en-US");

/** spec_watch stores "YYYY-MM-DD HH:MM:SS" UTC, so plain string max is correct. */
function latest(values: (string | null)[]): string | null {
  return values.reduce<string | null>(
    (max, value) => (value && value > (max ?? "") ? value : max),
    null,
  );
}

const KIND_LABEL: Record<string, string> = {
  tasks_done: "Task hoàn thành",
  spec_completed: "Spec hoàn thành",
};

/**
 * `/projects/[id]` — faithful port of the `chi-ti-du-an` design mockup
 * (`chi_ti_t_d_n_jam_task_manager.html`), painted with the `du-an` tokens in
 * `globals.css` (`.dark` flips them). The sidebar is **not** re-drawn here: the
 * page renders only the main column and inherits the app-wide `AppShell` +
 * `AppNav` rail from the root layout. Specs are the only progress source
 * (`listSpecs`), as on every other screen.
 */
export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = Number.isInteger(Number(id)) ? getProject(Number(id)) : undefined;
  if (!project) notFound();

  const specs = listSpecs(project.path);
  const total = sumStats(specs.map((s) => s.stats));

  const job = watchStatus();
  const snapshots = projectSnapshots(project.id);
  const notifications = recentNotifications(project.id, 10);
  const summary = {
    tracked: snapshots.length,
    active: snapshots.filter((s) => s.mode === "full").length,
    idle: snapshots.filter((s) => s.mode === "idle").length,
    lastCheckedAt: latest(snapshots.map((s) => s.last_checked_at)),
    lastChangedAt: latest(snapshots.map((s) => s.last_changed_at)),
  };

  const pct = total.done / (total.total || 1) * 100;
  const pctLabel = total.total
    ? `${Math.round(pct * 10) / 10}%`
    : "0%";
  const doneSpecs = specs.filter(
    (s) => s.hasTasks && s.stats.total > 0 && s.stats.done === s.stats.total,
  ).length;
  const activeSpecs = specs.filter(
    (s) => s.hasTasks && s.stats.total > 0 && s.stats.done < s.stats.total,
  ).length;

  return (
    <div className="min-h-full bg-surface-page text-ink font-sans antialiased">
      {/* Main Workspace (design: main) */}
      <main className="p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px]">
        {/* Breadcrumb & Contextual Header */}
        <header className="flex flex-col gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1 text-[13px] leading-5 text-ink-soft"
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
            <span className="text-ink font-medium">{project.name}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-ink">
                  {project.name}
                </h1>
                {total.total > 0 && total.pending > 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tabular-nums"
                  >
                    {pctLabel} · Còn {nf.format(total.pending)} task
                  </span>
                )}
                {total.total > 0 && total.pending === 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tabular-nums"
                  >
                    100% Hoàn thành
                  </span>
                )}
              </div>
              <p className="font-code text-xs leading-[18px] text-ink-soft truncate">
                {project.path}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <DesignRefreshButton label="Làm mới" />
            </div>
          </div>
        </header>

        {/* Project Progress Summary Banner */}
        <section
          aria-label={`Tổng hợp tiến độ dự án ${project.name}`}
          className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[22px] leading-7 font-semibold text-primary tabular-nums">
                {nf.format(total.done)} / {nf.format(total.total)}
              </span>
              <span className="text-sm leading-[22px] text-ink-soft">
                task đã hoàn thành
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tabular-nums">
                Đã xong: {nf.format(total.done)}
              </span>
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tabular-nums">
                Chưa xong: {nf.format(total.pending)}
              </span>
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tabular-nums">
                Tổng: {nf.format(total.total)}
              </span>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label={`Tiến độ ${project.name}`}
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-2.5 bg-surface-high rounded-sm overflow-hidden"
          >
            <div
              className={`h-full ${total.total > 0 && total.pending === 0 ? "bg-success-ink" : "bg-primary"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </section>

        {/* 2-Column Split: Specs (8 cols) + Auto-check & Recent Notifications (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Specs List */}
          <section aria-label="Danh sách Spec" className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[22px] leading-7 font-semibold text-ink">
                  Specs
                </h2>
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft font-code text-xs tabular-nums">
                  {specs.length}
                </span>
              </div>
              <span className="text-[13px] leading-5 text-ink-soft">
                {doneSpecs} đã hoàn tất · {activeSpecs} đang triển khai
              </span>
            </div>

            {specs.length === 0 ? (
              <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-2">
                <h3 className="font-display text-lg leading-6 font-semibold text-ink">
                  Không có spec nào
                </h3>
                <p className="text-sm leading-[22px] text-ink-soft">
                  Không tìm thấy thư mục specs/ hoặc thư mục trống.
                </p>
              </article>
            ) : (
              <div className="bg-surface-card border border-outline-soft rounded divide-y divide-outline-soft">
                {specs.map((s) => {
                  const specPct = s.stats.total ? (s.stats.done / s.stats.total) * 100 : 0;
                  const complete = s.hasTasks && s.stats.total > 0 && s.stats.done === s.stats.total;
                  const active = s.hasTasks && s.stats.total > 0 && s.stats.done < s.stats.total;
                  return (
                    <Link
                      key={s.slug}
                      href={`/projects/${project.id}/specs/${encodeURIComponent(s.slug)}`}
                      className={`block px-6 py-4 transition-colors duration-150 ease-out ${
                        active
                          ? "bg-surface-low hover:bg-surface-variant"
                          : "hover:bg-surface-low"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1">
                        {active ? (
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-code text-xs leading-[18px] font-bold text-primary truncate">
                              {s.slug}
                            </span>
                            <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold shrink-0">
                              Đang chạy
                            </span>
                          </div>
                        ) : (
                          <span className="font-code text-xs leading-[18px] text-ink truncate">
                            {s.slug}
                          </span>
                        )}
                        {!s.hasTasks ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink-soft font-code text-xs tabular-nums shrink-0">
                            —
                          </span>
                        ) : complete ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container font-code text-xs tabular-nums shrink-0">
                            {nf.format(s.stats.done)}/{nf.format(s.stats.total)}
                          </span>
                        ) : active ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container font-code text-xs tabular-nums shrink-0">
                            {nf.format(s.stats.done)}/{nf.format(s.stats.total)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink-soft font-code text-xs tabular-nums shrink-0">
                            0/{nf.format(s.stats.total)}
                          </span>
                        )}
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Tiến độ ${s.slug}`}
                        aria-valuenow={Math.round(specPct)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="w-full h-1.5 bg-surface-high rounded-sm overflow-hidden"
                      >
                        {s.hasTasks && s.stats.total > 0 && (
                          <div
                            className={`h-full ${complete ? "bg-success-ink" : "bg-primary"}`}
                            style={{ width: `${specPct}%` }}
                          />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Rail: Auto-check & Recent Notifications */}
          <aside className="lg:col-span-4 flex flex-col gap-7">
            {/* Auto-check Card */}
            <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg leading-6 font-semibold text-ink">
                  Auto-check
                </h2>
                {job.enabled ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold">
                    Chu kỳ: {Math.round(job.intervalMs / 1000)}s
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold">
                    Đang tắt
                  </span>
                )}
              </header>

              <div className="flex flex-col gap-2 text-[13px] leading-5">
                <div className="flex items-center justify-between gap-2 py-1 border-b border-outline-soft">
                  <span className="text-ink-soft">Spec theo dõi</span>
                  <span className="font-medium text-ink tabular-nums">
                    {summary.active} đang chạy · {summary.idle} đã 100%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1 border-b border-outline-soft">
                  <span className="text-ink-soft">Kiểm tra lúc</span>
                  <span className="font-code text-xs leading-[18px] text-ink tabular-nums">
                    {formatWatchTime(summary.lastCheckedAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-ink-soft">Thay đổi gần nhất</span>
                  <span className="font-code text-xs leading-[18px] text-primary tabular-nums">
                    {formatWatchTime(summary.lastChangedAt)}
                  </span>
                </div>
              </div>

              <p className="text-[13px] leading-5 text-ink-soft">
                {job.enabled
                  ? `Job chạy trong server mỗi ${Math.round(job.intervalMs / 1000)}s. Trang này chỉ hiển thị dữ liệu đã có — bấm "Làm mới" để đọc ngay.`
                  : "Auto-check đang tắt (TASK_WATCH_ENABLED=0)."}
              </p>
            </article>

            {/* Recent Notifications Card */}
            <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg leading-6 font-semibold text-ink">
                  Thông báo gần đây
                </h2>
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft font-code text-xs tabular-nums">
                  {notifications.length}
                </span>
              </header>

              {notifications.length === 0 ? (
                <p className="text-[13px] leading-5 text-ink-soft">
                  Chưa có thông báo nào.
                </p>
              ) : (
                <ul className="divide-y divide-outline-soft">
                  {notifications.map((row) => (
                    <li
                      key={row.id}
                      className="py-2 flex items-start justify-between gap-2"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-[11px] leading-4 font-semibold text-ink">
                          {KIND_LABEL[row.kind] ?? row.kind}
                        </span>
                        <span className="font-code text-xs leading-[18px] text-ink-soft truncate">
                          {row.slug ??
                            (row.task_ids.length > 0 ? row.task_ids.join(", ") : "—")}
                        </span>
                      </div>
                      <span className="font-code text-xs leading-[18px] text-ink-soft tabular-nums shrink-0">
                        {formatWatchTime(row.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </aside>
        </div>
      </main>
    </div>
  );
}