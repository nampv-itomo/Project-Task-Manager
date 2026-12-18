import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type Project = {
  id: number;
  name: string;
  path: string;
  created_at: string;
};

const globalForDb = globalThis as unknown as { __ptmDb?: Database.Database };

/** Shared connection for the whole app: one process, one WAL database. */
export function getDb(): Database.Database {
  if (!globalForDb.__ptmDb) {
    const dir = path.join(process.cwd(), "data");
    fs.mkdirSync(dir, { recursive: true });
    const db = new Database(path.join(dir, "projects.db"));
    db.pragma("journal_mode = WAL");
    db.exec(`CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      path TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS spec_watch (
      project_id INTEGER NOT NULL,
      slug TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'full',
      done_ids TEXT NOT NULL DEFAULT '[]',
      total INTEGER NOT NULL DEFAULT 0,
      done INTEGER NOT NULL DEFAULT 0,
      pending INTEGER NOT NULL DEFAULT 0,
      seeded INTEGER NOT NULL DEFAULT 0,
      file_mtime_ms INTEGER,
      last_checked_at TEXT,
      last_changed_at TEXT,
      PRIMARY KEY (project_id, slug)
    );
    -- Legacy table of the removed todo.md task watcher: dropped so databases
    -- created before the removal stay free of its dead rows.
    DROP TABLE IF EXISTS task_watch;
    CREATE TABLE IF NOT EXISTS notification_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      project_id INTEGER,
      project_name TEXT NOT NULL,
      slug TEXT,
      kind TEXT NOT NULL,
      task_ids TEXT NOT NULL DEFAULT '[]',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT
    );
    -- Daily completion counts for the overview velocity chart. Written by the
    -- watch tick (runner.ts) after each scan; one row per local day.
    CREATE TABLE IF NOT EXISTS daily_done (
      day TEXT PRIMARY KEY,
      done INTEGER NOT NULL DEFAULT 0
    );`);
    globalForDb.__ptmDb = db;
  }
  return globalForDb.__ptmDb;
}

/** Adds `delta` completed tasks to today's bucket (created on first write). */
export function recordDailyDone(delta: number): void {
  if (delta <= 0) return;
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  getDb()
    .prepare(
      `INSERT INTO daily_done (day, done) VALUES (?, ?)
       ON CONFLICT (day) DO UPDATE SET done = done + excluded.done`,
    )
    .run(day, delta);
}

/**
 * The last `days` daily buckets, oldest first, zero-filled for days with no
 * recorded completions — the overview velocity chart reads a continuous
 * series even on quiet days.
 */
export function dailyDoneSeries(days = 7): { day: string; done: number }[] {
  const rows = getDb()
    .prepare("SELECT day, done FROM daily_done ORDER BY day DESC LIMIT ?")
    .all(days) as { day: string; done: number }[];
  const byDay = new Map(rows.map((r) => [r.day, r.done]));
  const series: { day: string; done: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    const day = d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    series.push({ day, done: byDay.get(day) ?? 0 });
  }
  return series;
}

export function listProjects(): Project[] {
  return getDb()
    .prepare("SELECT * FROM projects ORDER BY created_at DESC, id DESC")
    .all() as Project[];
}

/** Row counts for the sidebar's nav badges (design: `Dự án 5`, `…thông báo 200`). */
export function countProjects(): number {
  const row = getDb().prepare("SELECT COUNT(*) AS n FROM projects").get() as { n: number };
  return row.n;
}

export function countNotifications(): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS n FROM notification_log")
    .get() as { n: number };
  return row.n;
}

/** Newest `spec_watch.last_checked_at`, for the sidebar's auto-check clock. */
export function lastWatchCheck(): string | null {
  const row = getDb()
    .prepare("SELECT MAX(last_checked_at) AS t FROM spec_watch")
    .get() as { t: string | null };
  return row.t ?? null;
}

export function getProject(id: number): Project | undefined {
  return getDb().prepare("SELECT * FROM projects WHERE id = ?").get(id) as
    | Project
    | undefined;
}

export function insertProject(name: string, projectPath: string): void {
  getDb()
    .prepare("INSERT INTO projects (name, path) VALUES (?, ?)")
    .run(name, projectPath);
}

export function updateProject(
  id: number,
  name: string,
  projectPath: string,
): void {
  getDb()
    .prepare("UPDATE projects SET name = ?, path = ? WHERE id = ?")
    .run(name, projectPath, id);
}

export function deleteProject(id: number): void {
  // spec_watch has no FK cascade: drop the project's snapshots in the same
  // transaction so no orphan row can be polled by the watch job.
  const remove = getDb().transaction((projectId: number) => {
    getDb().prepare("DELETE FROM spec_watch WHERE project_id = ?").run(projectId);
    getDb().prepare("DELETE FROM projects WHERE id = ?").run(projectId);
  });
  remove(id);
}
