import fs from "node:fs";
import Link from "next/link";
import { listProjects } from "@/lib/db";
import { listSpecs, sumStats } from "@/lib/specs";
import { DesignAddProjectForm } from "@/components/design-add-project-form";
import { EditProjectButton } from "@/components/edit-project-button";
import { RemoveProjectButton } from "@/components/remove-project-button";
import { DesignRefreshButton } from "@/components/design-refresh-button";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("en-US");

/**
 * `/projects` — the `du-an` design mockup (`d_n_task_manager.html`) painted
 * with the `du-an` tokens in `globals.css` (`.dark` flips them). The sidebar is
 * **not** re-drawn here: the page renders only the main column and inherits the
 * app-wide `AppShell` + `AppNav` rail from the root layout.
 */
export default function ProjectsPage() {
  const projects = listProjects().map((p) => {
    const specs = listSpecs(p.path);
    return {
      ...p,
      exists: fs.existsSync(p.path),
      specCount: specs.length,
      stats: sumStats(specs.map((s) => s.stats)),
    };
  });

  return (
    <div className="min-h-full bg-surface-page text-ink font-sans antialiased">
      {/* Main Workspace (design: main) */}
      <main className="p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px]">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-ink">
              Dự án
            </h1>
            <p className="text-sm leading-[22px] text-ink-soft">
              Danh sách dự án trên máy này (mỗi dự án đọc từ thư mục{" "}
              <span className="font-code text-xs text-ink">specs/</span>).
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DesignRefreshButton label="Quét lại tất cả" />
          </div>
        </header>

        {/* Add Project Card (design: card-elevated) */}
        <section aria-label="Thêm dự án mới">
          <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg leading-6 font-semibold text-ink">
                Thêm dự án
              </h2>
              <span className="text-[13px] leading-5 text-ink-soft">
                Trỏ tới thư mục gốc chứa{" "}
                <span className="font-code text-xs">specs/</span>
              </span>
            </header>

            <DesignAddProjectForm />
          </article>
        </section>

        {/* Projects List (design: card-action per project) */}
        <section aria-label="Danh sách dự án" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[22px] leading-7 font-semibold text-ink">
                Dự án
              </h2>
              <span
                role="status"
                className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft font-code text-xs tabular-nums"
              >
                {projects.length}
              </span>
            </div>
            <span className="text-[13px] leading-5 text-ink-soft">
              Nhấn vào từng dự án để xem danh sách Spec
            </span>
          </div>

          {projects.length === 0 ? (
            <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-2">
              <h3 className="font-display text-lg leading-6 font-semibold text-ink">
                Chưa có dự án nào
              </h3>
              <p className="text-sm leading-[22px] text-ink-soft">
                Thêm đường dẫn ở trên để bắt đầu.
              </p>
            </article>
          ) : (
            <div className="flex flex-col gap-4">
              {projects.map((p) => {
                const done = p.stats.total > 0 && p.stats.done === p.stats.total;
                const pct = p.stats.total
                  ? Math.round((p.stats.done / p.stats.total) * 1000) / 10
                  : 0;
                return (
                  <article
                    key={p.id}
                    className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-4 hover:border-outline transition-colors duration-150 ease-out"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg leading-6 font-semibold text-ink">
                            <Link
                              href={`/projects/${p.id}`}
                              className="hover:text-primary transition-colors duration-150 ease-out"
                            >
                              {p.name}
                            </Link>
                          </h3>
                          {!p.exists ? (
                            <span
                              role="status"
                              className="inline-flex items-center px-2 py-1 rounded-full bg-error-container text-on-error-container text-[11px] leading-4 font-semibold tabular-nums"
                            >
                              Không tìm thấy thư mục
                            </span>
                          ) : p.specCount === 0 ? (
                            <span
                              role="status"
                              className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tabular-nums"
                            >
                              Chưa có specs/
                            </span>
                          ) : done ? (
                            <span
                              role="status"
                              className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tabular-nums"
                            >
                              100% Hoàn thành
                            </span>
                          ) : (
                            <span
                              role="status"
                              className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tabular-nums"
                            >
                              {pct}% · Còn {nf.format(p.stats.pending)} task
                            </span>
                          )}
                        </div>
                        <p className="font-code text-xs leading-[18px] text-ink-soft truncate">
                          {p.path}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        {p.specCount > 0 && (
                          <div className="text-right">
                            <span className="font-code text-xs leading-[18px] text-ink tabular-nums">
                              {p.specCount} spec · {nf.format(p.stats.done)}/
                              {nf.format(p.stats.total)} task
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <EditProjectButton id={p.id} name={p.name} path={p.path} />
                          <RemoveProjectButton id={p.id} name={p.name} />
                        </div>
                      </div>
                    </div>

                    {/* Full-width progress track (design: h-2 bar) */}
                    {p.specCount > 0 && (
                      <div
                        role="progressbar"
                        aria-label={`Tiến độ ${p.name}`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="w-full h-2 bg-surface-high rounded-sm overflow-hidden"
                      >
                        <div
                          className={`h-full ${done ? "bg-success-ink" : "bg-primary"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

