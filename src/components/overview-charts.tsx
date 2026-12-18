import type { Stats } from "@/lib/specs";

/**
 * The overview page's three SVG charts (design: `tong-quan` mockup). Server
 * Components painting plain SVG with the **`du-an` design tokens** from
 * `globals.css` (`--color-primary`, `--color-secondary`, `--color-surface-*`,
 * `--color-ink*`, `--color-outline*`), so the charts follow the active theme
 * and light/dark mode with no JS — same recipe as the `/projects` design port.
 * Raw `<svg>` is a deliberate escape hatch: Astryx has no chart component.
 *
 * Colours are never the sole channel: every bar/point carries its number as
 * text, and the donut's segments are repeated as a legend with counts.
 */

/** Teal used for "done" everywhere on this screen (line, bars, donut). */
const DONE = "var(--color-primary, #005c55)";
/** Light peach for the unfinished part of a track (design secondary-container). */
const PENDING = "var(--color-secondary-container, #ffdcc3)";
/** Brown for the average reference line and the "đang triển khai" slice. */
const BROWN = "var(--color-secondary, #904d00)";
/** Orange for the "sắp xong" donut slice (mockup: #FA9129). */
const NEAR = "var(--color-warning-ink, #fa9129)";
/** Muted surface for empty tracks / the donut's background ring. */
const TRACK = "var(--color-surface-container, #eceef0)";
/** Faint gridline / axis ink. */
const GRID = "var(--color-surface-high, #e6e8ea)";
const AXIS = "var(--color-outline-soft, #bdc9c6)";
const INK_SOFT = "var(--color-ink-soft, #3e4947)";
const INK = "var(--color-ink, #191c1e)";
const CARD = "var(--color-surface-card, #ffffff)";

/** One day of the completion-velocity chart: `dd/mm` label + task count. */
export type VelocityPoint = { label: string; value: number };

/**
 * Round the axis top up so the two inner gridlines land on whole numbers:
 * half of `top` is `ceil(max/2)` steps, so labels never repeat (an all-zero
 * week used to print `1 / 1 / 0`).
 */
function axisTop(max: number): number {
  const step = Math.max(1, Math.ceil(max / 2));
  return step * 2;
}

/**
 * Area + line chart of tasks completed per day (7 days). The average rides a
 * dashed reference line and the peak point is labelled. `footerNote` is the
 * right-hand text of the card footer (ETA), matching the design.
 */
export function VelocityChart({
  points,
  footerNote,
}: {
  points: VelocityPoint[];
  footerNote?: string;
}) {
  const W = 420;
  const H = 185;
  const left = 36;
  const right = 408;
  const top = 20;
  const bottom = 140;
  const rawMax = Math.max(1, ...points.map((p) => p.value));
  const max = axisTop(rawMax);
  const y = (v: number) => bottom - (v / max) * (bottom - top);
  const x = (i: number) =>
    points.length === 1
      ? (left + right) / 2
      : left + (i * (right - left)) / (points.length - 1);
  const avg = Math.round(points.reduce((a, p) => a + p.value, 0) / points.length);
  const peak = points.reduce((a, p) => (p.value > a.value ? p : a), points[0]);
  // An all-zero week has no meaningful "peak": don't label or emphasise it.
  const hasPeak = peak.value > 0;
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");

  return (
    <div className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Số task hoàn thành mỗi ngày trong ${points.length} ngày gần nhất, trung bình ${avg} task/ngày`}
      >
        {/* Horizontal gridlines + y labels (0 / half / top) */}
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1={left}
              y1={y(max * f)}
              x2={right}
              y2={y(max * f)}
              stroke={f === 0 ? AXIS : GRID}
              strokeWidth={1}
            />
            <text
              x={left - 8}
              y={y(max * f) + 4}
              textAnchor="end"
              fill={INK_SOFT}
              fontFamily="var(--font-code), monospace"
              fontSize={11}
            >
              {Math.round(max * f)}
            </text>
          </g>
        ))}

        {/* Average reference line (dashed) */}
        <line
          x1={left}
          y1={y(avg)}
          x2={right}
          y2={y(avg)}
          stroke={BROWN}
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* Area fill + velocity line */}
        <polygon
          points={`${line} ${right},${bottom} ${left},${bottom}`}
          fill={DONE}
          fillOpacity={0.12}
        />
        <polyline
          fill="none"
          stroke={DONE}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={line}
        />

        {/* Data points; the peak gets a filled dot + its value */}
        {points.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={hasPeak && p === peak ? 4 : 3.5}
              fill={hasPeak && p === peak ? DONE : CARD}
              stroke={DONE}
              strokeWidth={2}
            />
            {hasPeak && p === peak && (
              <text
                x={x(i)}
                y={y(p.value) - 10}
                textAnchor="middle"
                fill={DONE}
                fontFamily="var(--font-code), monospace"
                fontSize={11}
                fontWeight={700}
              >
                {p.value}
              </text>
            )}
            <text
              x={x(i)}
              y={bottom + 22}
              textAnchor="middle"
              fill={hasPeak && p === peak ? INK : INK_SOFT}
              fontFamily="var(--font-code), monospace"
              fontSize={11}
              fontWeight={hasPeak && p === peak ? 700 : 400}
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="pt-2 border-t border-outline-soft flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-soft">
            <span className="inline-block w-2.5 h-0.5" style={{ background: DONE }} aria-hidden="true" />
            Task/ngày
          </span>
          <span className="flex items-center gap-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-soft">
            <span className="inline-block w-2.5 h-0.5" style={{ background: BROWN }} aria-hidden="true" />
            Trung bình ({avg})
          </span>
        </div>
        {footerNote && (
          <span className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink tabular-nums">
            {footerNote}
          </span>
        )}
      </div>
    </div>
  );
}

/** One project row of the workload chart. */
export type WorkloadRow = { name: string; stats: Stats };

/**
 * True-scale stacked horizontal bars: every track is the same width (the
 * largest project's total), so bar length compares workload across projects
 * while the filled part compares completion. `done/total` stays as text.
 */
export function WorkloadBars({ rows }: { rows: WorkloadRow[] }) {
  const maxTotal = Math.max(1, ...rows.map((r) => r.stats.total));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-4">
        {rows.map((r) => {
          const scale = (r.stats.total / maxTotal) * 100;
          const donePct = r.stats.total ? (r.stats.done / r.stats.total) * 100 : 0;
          return (
            <div key={r.name} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink truncate">
                  {r.name}
                </span>
                <span className="font-code text-xs text-ink-soft tabular-nums shrink-0">
                  {r.stats.done.toLocaleString("en-US")} / {r.stats.total.toLocaleString("en-US")}
                </span>
              </div>
              {/* Outer track = the project's share of the largest workload;
                  inner fill = its completion share of that track. */}
              <div
                className="w-full h-3 rounded-sm overflow-hidden flex"
                style={{ background: TRACK }}
              >
                <span
                  className="block h-full"
                  style={{
                    width: `${scale}%`,
                    background: `linear-gradient(to right, ${DONE} ${donePct}%, ${PENDING} ${donePct}%)`,
                  }}
                  role="img"
                  aria-label={`${r.name}: ${r.stats.done}/${r.stats.total} task (${Math.round(donePct)}%)`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="pt-2 border-t border-outline-soft flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-soft">
            <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: DONE }} aria-hidden="true" />
            Đã xong
          </span>
          <span className="flex items-center gap-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-soft">
            <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: PENDING }} aria-hidden="true" />
            Chưa xong
          </span>
        </div>
        <span className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-soft">
          Tỷ lệ thực tế
        </span>
      </div>
    </div>
  );
}

/** One donut segment: legend label + count. */
export type DonutSlice = { label: string; count: number; color: string };

/**
 * Spec-health donut: segments are drawn from counts with `stroke-dasharray`
 * on a shared circumference; the legend below repeats every count as text.
 */
export function SpecDonut({ total, slices }: { total: number; slices: DonutSlice[] }) {
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-center py-1">
        <svg
          viewBox="0 0 140 140"
          className="w-36 h-36"
          role="img"
          aria-label={`Phân bổ ${total} spec: ${slices.map((s) => `${s.label} ${s.count}`).join(", ")}`}
        >
          <circle cx={70} cy={70} r={R} fill="none" stroke={TRACK} strokeWidth={14} />
          {slices.map((s) => {
            const len = total ? (s.count / total) * C : 0;
            const el = (
              <circle
                key={s.label}
                cx={70}
                cy={70}
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={14}
                strokeDasharray={`${len} ${C}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += len;
            return el;
          })}
          <text x={70} y={67} textAnchor="middle" fill={INK} fontFamily="var(--font-display), sans-serif" fontSize={24} fontWeight={700}>
            {total}
          </text>
          <text x={70} y={85} textAnchor="middle" fill={INK_SOFT} fontFamily="var(--font-sans), sans-serif" fontSize={12}>
            Spec
          </text>
        </svg>
      </div>
      <div className="pt-2 border-t border-outline-soft flex flex-col gap-2">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[13px] leading-5 text-ink">
              <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </span>
            <span className="font-code text-xs text-ink tabular-nums">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export { DONE as CHART_DONE_COLOR, PENDING as CHART_PENDING_COLOR, BROWN as CHART_BROWN_COLOR, NEAR as CHART_NEAR_COLOR };