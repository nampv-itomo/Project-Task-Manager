# src/components — app nav, icons, forms, progress & watch UI

## Astryx migration (all components use Astryx primitives)

Every component here builds UI from `@astryxdesign/core` (see the shell's Astryx
invariants in `src/app/SKILL.md`). Primitives in use: `Button`, `IconButton`,
`TextInput`, `AlertDialog`, `Badge`, `Tooltip`, `ProgressBar`, `Icon`,
`Stack`/`HStack`, `Text`, `Heading`, `List`/`ListItem`, `EmptyState`,
`TabList`/`Tab`, `SideNav*`, `Layout`/`LayoutHeader`/`LayoutContent`/`LayoutPanel`,
`AppShell`, `Breadcrumbs`, `Collapsible`/`CollapsibleGroup`, `Grid`, `Card`.
Where the neutral theme's `IconName` union lacks a semantic name
(`dashboard`/`folder`/`moon`/`sun`/`refresh`/`plus`/`brand`/`folder-open`/`file-text`/
`check-circle`/`clipboard-list`), `icons.tsx` feeds a
**lucide-react** component into Astryx `Icon`'s `icon` slot (`astryx docs
icons`: a meaning not in the semantic list takes an SVG component directly).

Deliberate **native escape hatches** (Astryx has no equivalent, or one would
regress a documented a11y invariant — `astryx doctor` flags these as warnings,
not failures, and they are intentional):
- `icons.tsx` wraps **lucide-react** glyphs in Astryx `Icon` (no hand-drawn
  `<svg>`, no `className` defaults any more): Lucide owns the artwork, Astryx
  `Icon` owns size/colour, so every glyph follows the active theme and is sized
  by the slot it sits in. These meanings are not Astryx icon definitions, which
  is why they stay wrappers rather than `<Icon icon="folder">`.
- `theme-toggle.tsx` swaps its moon/sun glyph with CSS-driven
  `dark:hidden` / `hidden dark:inline` `<span>`s inside `IconButton`'s `icon`
  slot (the only remaining `className` in the components tree): no React state
  → no flash and no hydration mismatch on a server-rendered page. The swap keys
  off `.dark` on `<html>`, which `applyThemeMode` in `src/lib/theme-mode.ts`
  writes (seeded pre-paint by `themeInitScript`) — the toggle never touches
  `<html>` itself any more.
- `watch-status.tsx` keeps native `<section aria-labelledby>` (Astryx `Section`
  exposes no `id`/landmark role, so the labelled region needs native); its
  headings use `Heading`'s `id` prop for the label anchor. Time-pill hints now
  use Astryx `Tooltip` (the old `<span title>` hatch is gone) — `Badge` has no
  `title`/`tooltip` prop, and `Tooltip` also fires on keyboard focus.

Per-component notes below.

## design-* components — the `du-an` design's /projects page (non-Astryx)
- `design-notification-filters.tsx` (client) — the `lich-su-thong-bao` design's
  filter strip: `DesignNotificationFilters` renders the three chips as `<Link>`s
  (`?kind=`, drops `page`, keeps `size`) so filtering deep-links and the page
  stays a Server Component; `DesignNotificationPageSize` is the `?size=` picker
  kept as a token-styled native `<select>` (the mockup has no such control but
  the app's 10/20/50/100 contract stays; it keeps the active `kind`).
- `design-spec-switcher.tsx` — the `chi-ti-spec` design's left spec list
  (`/projects/[id]/specs/[slug]`): a 3-col card (`{project} · Specs` heading +
  count) of mono `<Link>` rows, current slug = `aria-current="page"` +
  `bg-surface-variant` bold primary. Server Component, serializable props only.
  It replaces the old Astryx `spec-switcher.tsx` (deleted).
- `design-add-project-form.tsx`, `design-refresh-button.tsx`
  are faithful ports of the mockup's add-project form / header button
  (the mockup's rail is **not** ported — `app-nav.tsx` is the app's only
  sidebar),
  painted with the `du-an` tokens in `globals.css` (raw Tailwind utilities on
  token-backed classes — deliberate escape hatches, see `src/app/SKILL.md`).
  They share the app's real behaviour: `setThemeMode` for the theme switch,
  `addProject`/`FolderPickerDialog` for the form, `router.refresh()` for the
  refresh button, and the shared `EditProjectButton`/`RemoveProjectButton`
  (Astryx dialogs) on each project card. `icons.tsx` also exports raw lucide
  glyphs (`FolderOpenGlyph`, `PlusGlyph`, `ChevronLeftGlyph`, `ChevronRightGlyph`)
  for these pages.

## app-nav.tsx (client) — `SideNav` in `AppShell`'s `sideNav` slot
- `resizable={false}`: the `du-an` design's rail is a fixed 256px column
  (mockup `lg:w-64`), so the drag-resize handle is off; collapse stays.
- Collapsed state lives on `<html data-sidebar-collapsed="1|0">`, not in React
  state: `layout.tsx`'s pre-paint script restores it from
  `localStorage["sidebar-collapsed"]` before first paint (no flash, no hydration
  mismatch); `SideNav`'s own collapsible rail renders the width/labels. React
  mirrors the value with `useSyncExternalStore` (document event
  `sidebar-collapsed-change`, server snapshot `false`) only for `aria-expanded`
  and the button label — never `setState` inside an effect (eslint
  `react-hooks/set-state-in-effect`).
- Below `AppShell`'s mobile breakpoint the same items move into the drawer
  `AppShell` builds from the nav slots (focus-trapped, focus returned to the
  toggle) — no hand-rolled drawer/fixed button here any more.
- Menu items: `NAV_ITEMS` = `/` Tổng quan, `/projects` Dự án; `SideNavItem`
  `as={Link}`, `isSelected` from `usePathname()` (`/projects/[id]` keeps
  "Dự án" active).
- Optional props feed the redesign's chrome: `counts?: NavCounts` (`totalProjects`,
  `totalNotifications`) render as `SideNavItem` `endContent` code badges, and
  `autoCheck?: NavAutoCheck` (`intervalMs`, `lastCheckedAt`, `enabled`) renders the
  footer block (divider + `StatusDot` + "Auto-check · Ns" + last-check clock from
  `formatWatchClock()` + the "Đồng bộ tự động…" note), matching the design's rail
  footer. `layout.tsx` computes both server-side (`countProjects`,
  `countNotifications`, `lastWatchCheck`, `watchStatus`) and passes them down.
- `ThemeToggle` position: `SideNavHeading`'s `headerEndContent` slot — the
  **top-right of the sidebar**, beside the "Task Manager" heading. That slot is
  `hidden` when the rail collapses, so `footerIcons` renders a second
  `ThemeToggle` **only while `collapsed`** (`footerIcons={collapsed ? … :
  undefined}`) — otherwise the theme could not be switched from a collapsed
  rail. Two mounts share the same external store, so they never disagree.

## theme-toggle.tsx (client) — the light/dark switch
- The click **must** go through `setThemeMode()` (`src/lib/theme-mode.ts`):
  `Providers` renders `<Theme mode>` from that store, so a click re-renders
  `Theme` with the other scheme and the whole UI follows. Writing `.dark` /
  `data-theme` by hand is the old design and it only ever moved the glyph —
  `Theme` on `mode="system"` strips `data-theme` on mount and `light-dark()`
  keeps following the OS. Do not "fix" the button by painting attributes again.
- `label`/`tooltip` name the action the next click performs (`Chuyển sang giao
  diện tối/sáng`) and the click calls `setThemeMode(otherThemeMode(mode))`;
  both read `useThemeMode()` from `src/lib/theme-mode-context.ts`, the one hook
  `Providers` also uses, so the button and `<Theme mode>` hydrate from the same
  seed (`layout.tsx`'s cookie, published through `ThemeModeContext`) and cannot
  disagree with the markup the server sent. The glyph stays CSS-driven (see the
  escape hatch above).

## spec-filter-tabs.tsx — deleted
- The `chi-ti-spec` design port renders the filter strip inline on
  `/projects/[id]/specs/[slug]` (a `role="tablist"` row of `<Link>`s →
  `?status=done|pending`), so this component was removed along with the old
  Astryx `spec-switcher.tsx`.

## add-project-form.tsx / remove-project-button.tsx / refresh-button.tsx (client)
- The `<form>` stays native (posts the `addProject` Server Action); `Stack`/
  `HStack` own all spacing — no grid `className`. `TextInput` carries the
  shared `status` error; `Chọn thư mục…` opens `folder-picker-dialog.tsx` (server-side folder browser via `listDirs`, macOS/Linux, hidden dirs skipped; header/footer fixed, list scrolls).
- `AddProjectForm` is **one single line** (name · path · `Chọn thư mục…` ·
  `Thêm dự án`): `HStack wrap="nowrap" align="end"`, the name field fixed at
  `width="14rem"`, the path field absorbing the leftover width with
  `containerClassName="flex-1 min-w-0"`. Two traps that used to break the line:
  `width="100%"` on a field makes its flex basis the whole container (it can
  never share a row), and `xstyle`/`containerXstyle` are StyleX-typed so plain
  `{ flexGrow: 1 }` objects fail `tsc` — token-backed Tailwind utilities on
  `containerClassName` are the way to flex a field.
- `RemoveProjectButton` confirms with `AlertDialog` before `deleteProject`.
- `edit-project-button.tsx` (client): per-row `Sửa` ghost Button opening a `Dialog`
  (`purpose="form"`) with a native `<form>` posting `updateProjectAction`
  (`useActionState`); name + path pre-filled, path re-pickable through
  `FolderPickerDialog`. Server action validates the path like `addProject`
  (absolute, exists, `~` expanded, UNIQUE → "Đường dẫn này đã được thêm.") and
  revalidates `/` + `/projects/[id]`; `db.updateProject()` does the UPDATE.
- `RefreshButton` = secondary `Button` + `useTransition` → `router.refresh()`;
  `isLoading` shows the pending state. Server pages read fresh data on refresh.

## progress.tsx (server components, read-only)
- `StatsPills({ stats })` — done/pending/total pills (thousands-separated via a
  module-level `Intl.NumberFormat`); `RampProgressBar({ stats })` — the
  progress-ramp bar (bucket from `pct`, `isLabelHidden`) without a value label,
  shared by the overview hero and the per-project table rows; `StatsBadges({ stats })`
  composes pills + a labelled ramp bar for one aggregate (page-level totals).
- `RowProgress({ stats })` — the **row** bar shared by spec rows
  (`/projects/[id]`) and phase rows (`/projects/[id]/specs/[slug]`): delegates to
  `RampProgressBar`, always called with **full** stats, never a filtered subset. It replaced the old
  bespoke `ProgressFill` (purple→green hue ramp painted behind row text):
  `List`/`ListItem` expose no full-bleed background slot and `ProgressBar`
  exposes no `className`, and stock variants drop the AA-over-pastel-fill
  problem. `%` stays multi-encoded (bar width + `done/total` badge), so colour
  is never the sole channel.
- `overview-charts.tsx` (server components) — the `/` overview's three
  charts (`VelocityChart` area+line of daily completions, `WorkloadBars` per-project completion
  stacked bars, `SpecDonut` spec-health donut). Raw SVG painted
  with the **`du-an` design tokens** from `globals.css` (`var(--color-primary)`
  teal, `--color-secondary*` brown/peach, `--color-surface-*`, `--color-ink*`,
  `--color-outline*`) so charts follow the theme and `.dark` mode with no JS;
  every segment carries its number as text (colour never the sole channel).
  Data: `dailyDoneSeries()` from `src/lib/db.ts`, fed by the watch tick.
  Exports `CHART_DONE_COLOR` / `CHART_PENDING_COLOR` / `CHART_BROWN_COLOR` /
  `CHART_NEAR_COLOR` / `CHART_EMPTY_COLOR` for the page's donut slices.
- **Invariant — these stay Server Components, so they must not pass a function
  prop to an Astryx Client Component** (`ProgressBar.formatValueLabel`,
  `Table` renderers, …): React serialises props across the server→client
  boundary and throws `Functions cannot be passed directly to Client
  Components`, which 500s the page and kills `next build` at *Collecting page
  data*. Use the component's default formatting, or precompute a string and
  pass it as a plain prop.

## auto-refresh.tsx (client)
- `AutoRefresh({ intervalMs, enabled })` renders `null`: polls `router.refresh()`
  on the watch job's interval so the server-rendered phase list tracks the
  auto-check tick. `refresh()` re-renders Server Components and merges the
  payload **without** losing scroll position or the open/closed state of native
  `<details>` (uncontrolled DOM state survives the merge).
- Pauses while `document.visibilityState === "hidden"`; a tab returning to
  visible refreshes once immediately, then resumes the interval.
  `enabled=false` (job tắt) or `intervalMs<=0` → no timer at all.
- Mounted only on `/projects/[id]/specs/[slug]` (gated by
  `watchStatus().enabled`). `/projects/[id]` keeps manual `↻ Làm mới` only.

## watch-status.tsx (server-rendered, read-only)
- `AutoCheckLine({ summary, enabled, intervalMs, id, heading, autoRefreshing })`
  — `autoRefreshing` (default `false`) only switches the footnote text to "tự
  làm mới theo cùng chu kỳ" when the page also mounts `AutoRefresh`; job state
  for a project (tracked/active/idle counts) or a single spec
  (`summary.mode` → badge `Đang theo dõi task` / `Đã 100% — chỉ theo dõi
  file`). Empty states: `Auto-check đang tắt (TASK_WATCH_ENABLED=0).` when the
  job is off, `Chưa có snapshot nào…` when nothing is tracked.
- `NotificationLog({ rows, id, heading })` — ≤10 recent `notification_log`
  rows as `List`/`ListItem` (start time pill · kind label + slug · task IDs +
  error/hint notes · status badge). UTC+7 time, full UTC timestamp in the
  `Tooltip`. Kind labels: `Task hoàn thành` = task **trong spec** vừa `[x]`
  (không phải dạng todo.md cũ), `Spec hoàn thành`. Status badge (`Đã gửi`
  success / `Gửi lỗi` error / `Chưa cấu hình Telegram` warning) — always
  text, never colour-only; `error` also shows `Đã thử N lần · <redacted
  error>`. Fixed-height pages scroll it by putting it in `Layout`'s `end` slot
  with `LayoutPanel isScrollable` — the old `className`/`listClassName` flex+
  overflow hooks are gone.
- Status/colour pairings go through Astryx Badge/Icon variants; secondary text
  uses `color="secondary"`.
- **No client JS of its own**: these stay server-rendered snapshots. The only
  client islands they pull in are Astryx's own interactive components
  (`Tooltip` is `'use client'` internally, which is fine from a Server
  Component). Auto-refresh, where it exists, comes from a separate
  `AutoRefresh` mount on the page (spec page only). Other pages: users refresh
  with the `↻ Làm mới` button (`refresh-button.tsx`).
