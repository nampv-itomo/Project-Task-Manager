import fs from "node:fs";
import Link from "next/link";
import { dailyDoneSeries, listProjects } from "@/lib/db";
import { listSpecs, sumStats } from "@/lib/specs";
import {
  SpecDonut,
  VelocityChart,
  WorkloadBars,
  CHART_BROWN_COLOR,
  CHART_DONE_COLOR,
  CHART_EMPTY_COLOR,
  CHART_NEAR_COLOR,
  type DonutSlice,
  type VelocityPoint,
} from "@/components/overview-charts";
import { DesignRefreshButton } from "@/components/design-refresh-button";
import { PlusIcon } from "@/components/icons";
import { CheckCircle2, ClipboardList, FileText, FolderOpen } from "lucide-react";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("en-US");

/** `dd/mm` label of a `daily_done` day key (`yyyy-mm-dd`). */
function dayLabel(day: string): string {
  return day.slice(8, 10) + "/" + day.slice(5, 7);
}

/**
 * `/` — the `tong-quan` design mockup (`t_ng_quan_task_manager.html`) painted
 * with the `du-an` tokens in `globals.css` (`.dark` flips them), the same
 * faithful-port recipe as `/projects`. The sidebar is **not** re-drawn here:
 * the page renders only the main column and inherits the app-wide `AppShell`
 * + `AppNav` rail from the root layout.
 */
export default function Home() {
  const projects = listProjects().map((p) => {
    const specs = listSpecs(p.path);
    return {
      ...p,
      exists: fs.existsSync(p.path),
      specCount: specs.length,
      stats: sumStats(specs.map((s) => s.stats)),
      specStats: specs.map((s) => s.stats),
    };
  });

  const total = sumStats(projects.map((p) => p.stats));
  const specCount = projects.reduce((n, p) => n + p.specCount, 0);
  const pct = total.total ? Math.round((total.done / total.total) * 100) : 0;
  const donePct = total.total ? Math.round((total.done / total.total) * 1000) / 10 : 0;
  const pendingPct = total.total ? Math.round((total.pending / total.total) * 1000) / 10 : 0;

  // Spec health buckets (design: donut) — every spec of every project.
  const allSpecStats = projects.flatMap((p) => p.specStats);
  const specDone = allSpecStats.filter((s) => s.total > 0 && s.done === s.total).length;
  const specNear = allSpecStats.filter(
    (s) => s.total > 0 && s.done < s.total && s.done / s.total > 0.9,
  ).length;
  const specActive = allSpecStats.filter((s) => s.total > 0 && s.done / s.total <= 0.9).length;
  const specEmpty = allSpecStats.filter((s) => s.total === 0).length;
  const donutSlices: DonutSlice[] = [
    { label: "Hoàn thành 100%", count: specDone, color: CHART_DONE_COLOR },
    { label: "Sắp xong (>90%)", count: specNear, color: CHART_NEAR_COLOR },
    { label: "Đang triển khai", count: specActive, color: CHART_BROWN_COLOR },
    { label: "Chưa có task", count: specEmpty, color: CHART_EMPTY_COLOR },
  ];

  // Velocity chart: real per-day completions recorded by the watch tick.
  const velocity: VelocityPoint[] = dailyDoneSeries(7).map((d) => ({
    label: dayLabel(d.day),
    value: d.done,
  }));
  const avg = Math.round(velocity.reduce((a, p) => a + p.value, 0) / velocity.length);
  const etaDays = total.pending > 0 && avg > 0 ? Math.ceil(total.pending / avg) : null;

  // Workload bars: biggest project first (each bar = its own completion).
  const workload = [...projects]
    .sort((a, b) => b.stats.total - a.stats.total)
    .map((p) => ({ name: p.name, stats: p.stats }));

  // Hero footnote: completed projects + where the backlog lives.
  const completedNames = projects
    .filter((p) => p.stats.total > 0 && p.stats.done === p.stats.total)
    .map((p) => p.name);
  const backlog = [...projects].sort((a, b) => b.stats.pending - a.stats.pending)[0];
  const backlogShare =
    backlog && total.pending > 0
      ? Math.round((backlog.stats.pending / total.pending) * 1000) / 10
      : 0;

  const kpis = [
    {
      label: "Dự án đang theo dõi",
      value: nf.format(projects.length),
      note: `${completedNames.length} dự án đạt 100%`,
      noteClass: "text-success-ink",
      glyph: <FolderOpenGlyph />,
      glyphClass: "text-primary",
    },
    {
      label: "Tổng số Spec",
      value: nf.format(specCount),
      note: `${specDone} spec hoàn tất`,
      noteClass: "text-ink-soft",
      glyph: <FileTextGlyph />,
      glyphClass: "text-primary",
    },
    {
      label: "Task đã xong",
      value: nf.format(total.done),
      note: `${donePct}% tổng khối lượng`,
      noteClass: "text-primary",
      glyph: <CheckCircleGlyph />,
      glyphClass: "text-success-ink",
    },
    {
      label: "Task chưa xong",
      value: nf.format(total.pending),
      note: `${pendingPct}% tồn đọng`,
      noteClass: "text-warning-ink",
      glyph: <PendingGlyph />,
      glyphClass: "text-warning-ink",
    },
  ];

  return (
    <div className="min-h-full bg-surface-page text-ink font-sans antialiased">
      {/* Main Workspace (design: main) */}
      <main className="p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px]">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-ink">
              Tổng quan tiến độ
            </h1>
            <p className="text-sm leading-[22px] text-ink-soft">
              Theo dõi mức độ hoàn thành task (Spec Kit) và tốc độ xử lý trên toàn bộ{" "}
              {projects.length} dự án.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DesignRefreshButton label="Làm mới dữ liệu" />
          </div>
        </header>

        {projects.length === 0 ? (
          <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-3">
            <h2 className="font-display text-lg leading-6 font-semibold text-ink">
              Chưa có dự án nào
            </h2>
            <p className="text-sm leading-[22px] text-ink-soft">
              Thêm một dự án local (thư mục có specs/) để bắt đầu theo dõi tiến độ.
            </p>
            <Link
              href="/projects"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary border border-primary text-[13px] leading-[18px] font-semibold transition-colors duration-150 ease-out hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary w-fit"
            >
              <PlusIcon />
              Thêm dự án
            </Link>
          </article>
        ) : (
          <>
            {/* Hero global progress banner (design: headline + pills, then a
                full-width track, then the footnote) */}
            <section
              aria-label="Tiến độ toàn cục"
              className="bg-surface-card border border-outline-soft rounded-md p-6 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-[22px] leading-7 font-semibold text-ink">
                    Toàn cục
                  </span>
                  <span className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-primary tabular-nums">
                    {pct}%
                  </span>
                  <span className="text-sm leading-[22px] text-ink-soft">hoàn thành</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tracking-[0.2px] tabular-nums"
                  >
                    Đã xong: {nf.format(total.done)}
                  </span>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tracking-[0.2px] tabular-nums"
                  >
                    Chưa xong: {nf.format(total.pending)}
                  </span>
                  <span
                    role="status"
                    className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tracking-[0.2px] tabular-nums"
                  >
                    Tổng: {nf.format(total.total)}
                  </span>
                </div>
              </div>

              {/* Segmented global progress bar */}
              <div
                className="w-full h-3 rounded-sm overflow-hidden flex"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Tiến độ toàn cục ${pct}%`}
              >
                <div
                  className="h-full bg-primary"
                  style={{ width: `${total.total ? (total.done / total.total) * 100 : 0}%` }}
                />
                <div
                  className="h-full bg-secondary-container"
                  style={{ width: `${total.total ? (total.pending / total.total) * 100 : 0}%` }}
                />
              </div>

              <p className="text-[13px] leading-5 text-ink-soft">
                {completedNames.length > 0 && (
                  <>
                    {completedNames.length} dự án đã đạt 100% (
                    {completedNames.map((name, i) => (
                      <span key={name}>
                        {i > 0 ? ", " : ""}
                        <span className="text-ink font-medium">{name}</span>
                      </span>
                    ))}
                    ).{" "}
                  </>
                )}
                {backlog && backlog.stats.pending > 0 && (
                  <>
                    {backlogShare}% task tồn đọng nằm ở{" "}
                    <span className="text-ink font-medium">{backlog.name}</span>.
                  </>
                )}
              </p>
            </section>

            {/* 4 KPI summary cards (design: label + icon, value, note) */}
            <section
              aria-label="Chỉ số tổng hợp"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 items-stretch"
            >
              {kpis.map((k) => (
                <article
                  key={k.label}
                  className="h-full bg-surface-card border border-outline-soft rounded p-6 flex flex-col justify-between gap-4"
                >
                  <header className="flex items-center justify-between gap-2">
                    <h2 className="text-[13px] leading-[18px] font-semibold tracking-[0.1px] text-ink-soft">
                      {k.label}
                    </h2>
                    <span className={k.glyphClass}>{k.glyph}</span>
                  </header>
                  <div className="flex flex-col gap-1">
                    <span className="font-display text-[40px] leading-[46px] font-bold tracking-[-0.75px] text-ink tabular-nums">
                      {k.value}
                    </span>
                    <span className={`text-[13px] leading-5 tabular-nums ${k.noteClass}`}>
                      {k.note}
                    </span>
                  </div>
                </article>
              ))}
            </section>

            {/* 3-chart analytical row (design: 5 / 4 / 3 of 12 columns) */}
            <section
              aria-label="Biểu đồ phân tích tiến độ"
              className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch"
            >
              <article className="lg:col-span-5 h-full bg-surface-card border border-outline-soft rounded p-6 flex flex-col justify-between gap-4">
                <header className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.15px] text-ink">
                      Nhịp độ hoàn thành Task
                    </h2>
                    <p className="text-[13px] leading-5 text-ink-soft">
                      Số task hoàn thành mỗi ngày (7 ngày gần nhất)
                    </p>
                  </div>
                  <span className="font-code text-xs text-primary tabular-nums shrink-0">
                    TB {avg}/ngày
                  </span>
                </header>
                <VelocityChart
                  points={velocity}
                  footerNote={
                    etaDays === null
                      ? "Chưa có dữ liệu nhịp độ để ước tính."
                      : `Ước tính xong: ~${etaDays} ngày`
                  }
                />
              </article>

              <article className="lg:col-span-4 h-full bg-surface-card border border-outline-soft rounded p-6 flex flex-col justify-between gap-4">
                <header className="flex flex-col gap-1">
                  <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.15px] text-ink">
                    Quy mô &amp; Tồn đọng dự án
                  </h2>
                  <p className="text-[13px] leading-5 text-ink-soft">
                    Tỷ lệ hoàn thành task của {projects.length} dự án
                  </p>
                </header>
                <WorkloadBars rows={workload} />
              </article>

              <article className="lg:col-span-3 h-full bg-surface-card border border-outline-soft rounded p-6 flex flex-col justify-between gap-4">
                <header className="flex flex-col gap-1">
                  <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.15px] text-ink">
                    Sức khỏe Spec
                  </h2>
                  <p className="text-[13px] leading-5 text-ink-soft">
                    Phân bổ trạng thái {specCount} spec
                  </p>
                </header>
                <SpecDonut total={specCount} slices={donutSlices} />
              </article>
            </section>

            {/* Project progress table (design: table-standard) */}
            <section aria-label="Tiến độ từng dự án" className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-[22px] leading-7 font-semibold text-ink">
                  Tiến độ từng dự án
                </h2>
                <p className="text-[13px] leading-5 text-ink-soft">
                  Chọn một dự án để xem danh sách spec và các phase chi tiết.
                </p>
              </div>

              <div className="w-full bg-surface-card border border-outline-soft rounded overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead className="bg-surface-low border-b border-outline-soft">
                    <tr>
                      <th
                        scope="col"
                        className="px-6 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                      >
                        Dự án
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft text-right"
                      >
                        Spec
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft w-64"
                      >
                        Tiến độ
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft text-right"
                      >
                        Task
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft text-right"
                      >
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-soft">
                    {projects.map((p) => {
                      const rowPct = p.stats.total
                        ? Math.round((p.stats.done / p.stats.total) * 1000) / 10
                        : 0;
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-surface-low transition-colors duration-150 ease-out"
                        >
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <Link
                                href={`/projects/${p.id}`}
                                className="text-[15px] leading-[22px] font-semibold text-ink hover:text-primary transition-colors duration-150 ease-out"
                              >
                                {p.name}
                              </Link>
                              <span className="font-code text-xs text-ink-soft">{p.path}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right font-code text-xs text-ink tabular-nums">
                            {p.specCount}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-sm overflow-hidden" style={{ background: "var(--color-surface-high)" }}>
                                <div
                                  className="h-full"
                                  style={{
                                    width: `${rowPct}%`,
                                    background:
                                      p.stats.total > 0 && p.stats.done === p.stats.total
                                        ? "var(--color-success-ink)"
                                        : "var(--color-primary)",
                                  }}
                                />
                              </div>
                              <span className="font-code text-xs text-ink tabular-nums w-12 text-right">
                                {rowPct}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right font-code text-xs text-ink tabular-nums">
                            {nf.format(p.stats.done)}/{nf.format(p.stats.total)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {!p.exists ? (
                              <span
                                role="status"
                                className="inline-flex items-center px-2 py-1 rounded-full bg-error-container text-on-error-container text-[11px] leading-4 font-semibold tracking-[0.2px]"
                              >
                                Không tìm thấy thư mục
                              </span>
                            ) : p.specCount === 0 ? (
                              <span
                                role="status"
                                className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tracking-[0.2px]"
                              >
                                Chưa có specs/
                              </span>
                            ) : p.stats.total > 0 && p.stats.done === p.stats.total ? (
                              <span
                                role="status"
                                className="inline-flex items-center px-2 py-1 rounded-full bg-success-container text-on-success-container text-[11px] leading-4 font-semibold tracking-[0.2px]"
                              >
                                Hoàn thành
                              </span>
                            ) : (
                              <span
                                role="status"
                                className="inline-flex items-center px-2 py-1 rounded-full bg-warning-container text-on-warning-container text-[11px] leading-4 font-semibold tracking-[0.2px]"
                              >
                                Còn {nf.format(p.stats.pending)} task
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

/* Raw lucide glyphs for the KPI cards (design: folder_open / description /
   check_circle / pending_actions), sized 20px per the mockup; colour inherits
   from the card's `text-*` class. */
function FolderOpenGlyph() {
  return <FolderOpen size={20} aria-hidden="true" />;
}

function FileTextGlyph() {
  return <FileText size={20} aria-hidden="true" />;
}

function CheckCircleGlyph() {
  return <CheckCircle2 size={20} aria-hidden="true" />;
}

function PendingGlyph() {
  return <ClipboardList size={20} aria-hidden="true" />;
}