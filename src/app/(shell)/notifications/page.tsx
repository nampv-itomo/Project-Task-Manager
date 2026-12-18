import Link from "next/link";
import {
  allNotifications,
  NOTIFICATIONS_PAGE_SIZES,
  NOTIFICATIONS_PER_PAGE,
  normalizeNotificationSize,
} from "@/lib/watch/store";
import { formatWatchTime } from "@/lib/watch/time";
import type { NotificationRow } from "@/lib/watch/types";
import { DesignRefreshButton } from "@/components/design-refresh-button";
import {
  DesignNotificationFilters,
  DesignNotificationPageSize,
} from "@/components/design-notification-filters";
import { ChevronLeftGlyph, ChevronRightGlyph } from "@/components/icons";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("en-US");

/** `lich-su-thong-bao` design filter values (`?kind=`). */
const KIND_VALUES = ["spec_completed", "tasks_done"] as const;
type Kind = (typeof KIND_VALUES)[number];

const KIND_LABEL: Record<Kind, string> = {
  spec_completed: "Spec hoàn thành",
  tasks_done: "Task hoàn thành",
};

/** Status pill classes per `notification_log.status` (design: rounded-full badge). */
const STATUS_PILL: Record<NotificationRow["status"], string> = {
  sent: "bg-success-container text-on-success-container",
  error: "bg-error-container text-on-error-container",
  skipped_no_config: "bg-warning-container text-on-warning-container",
  pending: "bg-surface-container text-ink border border-outline-soft",
};

const STATUS_LABEL: Record<NotificationRow["status"], string> = {
  sent: "Đã gửi",
  error: "Gửi lỗi",
  skipped_no_config: "Chưa cấu hình Telegram",
  pending: "Đang chờ",
};

/**
 * `/notifications` — faithful port of the `lich-su-thong-bao` design mockup
 * (`l_ch_s_th_ng_b_o_task_manager.html`), painted with the `du-an` tokens in
 * `globals.css` (`.dark` flips them), the same recipe as `/` and `/projects`.
 * The sidebar is **not** re-drawn here: the page renders only the main column
 * and inherits the app-wide `AppShell` + `AppNav` rail from the root layout.
 *
 * Every Telegram message ever queued, across **all** projects, newest first,
 * `?size=` (default 20) per page. The design's filter strip is `?kind=`
 * (`spec_completed` / `tasks_done`, absent = all); paging and size stay plain
 * URLs, so the screen remains a Server Component with no client data fetching.
 * A hand-typed or stale `?page=` past the last page falls back to page 1.
 */
export default async function NotificationsPage({
  searchParams,
}: PageProps<"/notifications">) {
  const { page: rawPage, size: rawSize, kind: rawKind } = await searchParams;
  const pick = (raw: string | string[] | undefined) =>
    Array.isArray(raw) ? raw[0] ?? "" : raw ?? "";
  const requested = Number.parseInt(pick(rawPage), 10);
  const wanted = Number.isNaN(requested) ? 1 : Math.max(1, requested);
  const size = normalizeNotificationSize(pick(rawSize));
  const kind = KIND_VALUES.find((value) => value === pick(rawKind));

  let page = wanted;
  let { rows, total } = allNotifications(page, size, kind);
  if (rows.length === 0 && page !== 1) {
    page = 1;
    ({ rows, total } = allNotifications(page, size, kind));
  }

  const pageCount = Math.max(1, Math.ceil(total / size));
  const first = total === 0 ? 0 : (page - 1) * size + 1;
  const last = (page - 1) * size + rows.length;

  // Every control keeps the other two params: page links carry `kind` + `size`,
  // filter chips carry `size` (and drop `page`), the size picker carries `kind`.
  const pageHref = (next: number) => {
    const query = new URLSearchParams();
    if (kind) query.set("kind", kind);
    if (size !== NOTIFICATIONS_PER_PAGE) query.set("size", String(size));
    if (next > 1) query.set("page", String(next));
    const qs = query.toString();
    return qs ? `/notifications?${qs}` : "/notifications";
  };

  // Design pagination: first, a window of 5 around the current page, ellipsis,
  // then the last page (mockup: `1 2 3 4 5 … 10`).
  const windowStart = Math.max(1, Math.min(page - 2, pageCount - 4));
  const windowEnd = Math.min(pageCount, windowStart + 4);
  const pages: number[] = [];
  for (let n = windowStart; n <= windowEnd; n += 1) pages.push(n);

  return (
    <div className="min-h-full bg-surface-page text-ink font-sans antialiased">
      {/* Main Workspace (design: main) */}
      <main className="p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px]">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-ink">
              Lịch sử thông báo
            </h1>
            <p className="text-sm leading-[22px] text-ink-soft">
              Thông báo đã gửi (kèm lỗi và bản ghi bị bỏ qua) của tất cả dự án, mới
              nhất trước — {size} bản ghi mỗi trang.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DesignRefreshButton label="Làm mới" />
          </div>
        </header>

        {/* Filter & Summary Strip (design: heading + count badge + filter chips) */}
        <section
          aria-label="Bộ lọc thông báo"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[22px] leading-7 font-semibold text-ink">
              Thông báo
            </h2>
            <span
              role="status"
              className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container text-ink border border-outline-soft font-code text-xs tabular-nums"
            >
              {nf.format(total)}
            </span>
          </div>

          <DesignNotificationFilters size={size} />
        </section>

        {/* Notification Table (design: table-standard) */}
        <section aria-label="Danh sách thông báo">
          {rows.length === 0 ? (
            <article className="bg-surface-card border border-outline-soft rounded p-6 flex flex-col gap-2">
              <h3 className="font-display text-lg leading-6 font-semibold text-ink">
                Chưa có thông báo nào
              </h3>
              <p className="text-sm leading-[22px] text-ink-soft">
                Auto-check ghi mọi thông báo Telegram vào đây khi có task vừa hoàn
                thành.
              </p>
            </article>
          ) : (
            <div className="w-full bg-surface-card border border-outline-soft rounded overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead className="bg-surface-low border-b border-outline-soft">
                  <tr>
                    <th
                      scope="col"
                      className="px-6 py-4 w-36 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                    >
                      Thời gian
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 w-40 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                    >
                      Dự án
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 w-44 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                    >
                      Loại sự kiện
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                    >
                      Spec &amp; Task
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-4 w-32 text-right text-[11px] leading-4 font-semibold tracking-[0.2px] uppercase text-ink-soft"
                    >
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-soft">
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-surface-low transition-colors duration-150 ease-out"
                    >
                      <td className="px-6 py-4 font-code text-xs text-ink-soft tabular-nums">
                        {formatWatchTime(row.created_at)}
                      </td>
                      <td className="px-4 py-4 text-[13px] leading-[18px] font-semibold tracking-[0.1px]">
                        {row.project_id === null ? (
                          <span className="text-ink">{row.project_name}</span>
                        ) : (
                          <Link
                            href={`/projects/${row.project_id}`}
                            className="text-ink hover:text-primary transition-colors duration-150 ease-out"
                          >
                            {row.project_name}
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {row.kind === "spec_completed" ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-sm bg-surface-variant text-primary text-[11px] leading-4 font-semibold tracking-[0.2px]">
                            {KIND_LABEL[row.kind]}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-sm bg-surface-container text-ink border border-outline-soft text-[11px] leading-4 font-semibold tracking-[0.2px]">
                            {KIND_LABEL[row.kind]}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          {row.slug && (
                            <span className="font-code text-xs text-ink">
                              {row.slug}
                            </span>
                          )}
                          {row.task_ids.length > 0 && (
                            <span className="font-code text-xs text-ink-soft">
                              {row.task_ids.join(", ")}
                            </span>
                          )}
                          {row.status === "error" && row.last_error && (
                            <span className="font-code text-xs text-error-ink">
                              Đã thử {row.attempts} lần · {row.last_error}
                            </span>
                          )}
                          {row.status === "skipped_no_config" && (
                            <span className="font-code text-xs text-warning-ink">
                              Thiếu TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID — message bị
                              bỏ qua.
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          role="status"
                          className={`inline-flex items-center px-2 py-1 rounded-full text-[11px] leading-4 font-semibold tracking-[0.2px] ${STATUS_PILL[row.status] ?? STATUS_PILL.pending}`}
                        >
                          {STATUS_LABEL[row.status] ?? row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pagination Footer (design: summary + page buttons) */}
        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <span className="text-[13px] leading-5 text-ink-soft tabular-nums">
            Trang {page}/{pageCount} · hiển thị {nf.format(first)}–{nf.format(last)}/
            {nf.format(total)}
          </span>

          <div className="flex items-center gap-2">
            <DesignNotificationPageSize
              size={size}
              options={NOTIFICATIONS_PAGE_SIZES.map((n) => ({
                value: String(n),
                label: `${n} bản ghi`,
              }))}
            />

            {pageCount > 1 && (
              <>
                {page > 1 ? (
                  <Link
                    href={pageHref(page - 1)}
                    aria-label="Trang trước"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink hover:bg-surface-low transition-colors duration-150 ease-out"
                  >
                    <ChevronLeftGlyph />
                  </Link>
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink-soft opacity-50"
                  >
                    <ChevronLeftGlyph />
                  </span>
                )}

                {pages.map((n) =>
                  n === page ? (
                    <span
                      key={n}
                      aria-current="page"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-primary text-on-primary font-code text-xs tabular-nums"
                    >
                      {n}
                    </span>
                  ) : (
                    <Link
                      key={n}
                      href={pageHref(n)}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink font-code text-xs tabular-nums hover:bg-surface-low transition-colors duration-150 ease-out"
                    >
                      {n}
                    </Link>
                  ),
                )}

                {pageCount > windowEnd && (
                  <>
                    <span className="px-1 font-code text-xs text-ink-soft">…</span>
                    <Link
                      href={pageHref(pageCount)}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink font-code text-xs tabular-nums hover:bg-surface-low transition-colors duration-150 ease-out"
                    >
                      {pageCount}
                    </Link>
                  </>
                )}

                {page < pageCount ? (
                  <Link
                    href={pageHref(page + 1)}
                    aria-label="Trang sau"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink hover:bg-surface-low transition-colors duration-150 ease-out"
                  >
                    <ChevronRightGlyph />
                  </Link>
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-card border border-outline-soft text-ink-soft opacity-50"
                  >
                    <ChevronRightGlyph />
                  </span>
                )}
              </>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}