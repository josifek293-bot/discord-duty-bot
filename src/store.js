import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const DAY = 24 * 60 * 60 * 1000;
const PERIODS = { week: 7 * DAY, month: 30 * DAY, all: Infinity };

/**
 * Shifts in a single SQLite file. A running shift is a row without ended_at,
 * and the unique index guarantees that nobody can have two of them.
 */
export function openStore(path, now = Date.now) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      ended_by TEXT,
      reminded_at INTEGER
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_running_shift ON shifts (user_id) WHERE ended_at IS NULL;
    CREATE INDEX IF NOT EXISTS shifts_by_end ON shifts (ended_at, user_id);
  `);

  const running = db.prepare("SELECT id, started_at AS startedAt FROM shifts WHERE user_id = ? AND ended_at IS NULL");
  const insert = db.prepare("INSERT INTO shifts (user_id, started_at) VALUES (?, ?)");
  const finish = db.prepare("UPDATE shifts SET ended_at = ?, ended_by = ? WHERE id = ?");
  const totals = db.prepare("SELECT COUNT(*) AS shifts, COALESCE(SUM(ended_at - started_at), 0) AS ms FROM shifts WHERE user_id = ? AND ended_at IS NOT NULL");
  const count = db.prepare("SELECT COUNT(*) AS count FROM shifts WHERE ended_at IS NULL");
  const board = db.prepare(`
    SELECT user_id AS userId, COUNT(*) AS shifts, SUM(ended_at - started_at) AS ms
    FROM shifts WHERE ended_at >= ? GROUP BY user_id ORDER BY ms DESC, user_id LIMIT ?`);
  const due = db.prepare("SELECT id, user_id AS userId, started_at AS startedAt FROM shifts WHERE ended_at IS NULL AND reminded_at IS NULL AND started_at <= ?");
  const remind = db.prepare("UPDATE shifts SET reminded_at = ? WHERE id = ?");

  const statsOf = userId => {
    const { shifts, ms } = totals.get(userId);
    return { shifts, totalSeconds: Math.floor(ms / 1000), startedAt: running.get(userId)?.startedAt ?? null };
  };

  return {
    start(userId) {
      const current = running.get(userId);
      if (current) return { changed: false, startedAt: current.startedAt };
      const startedAt = now();
      insert.run(userId, startedAt);
      return { changed: true, startedAt };
    },
    /** With shiftId only that shift can be ended, so an old reminder cannot stop a newer shift. */
    end(userId, { shiftId = null, endedBy = null } = {}) {
      const current = running.get(userId);
      if (!current || (shiftId !== null && current.id !== shiftId)) return { changed: false };
      const endedAt = Math.max(now(), current.startedAt);
      finish.run(endedAt, endedBy, current.id);
      return { changed: true, seconds: Math.floor((endedAt - current.startedAt) / 1000), totalSeconds: statsOf(userId).totalSeconds };
    },
    stats: statsOf,
    countOnDuty: () => count.get().count,
    /** Finished shifts only; a shift belongs to the period in which it ended. */
    leaderboard(period = "week", limit = 10) {
      const since = PERIODS[period] === Infinity ? 0 : now() - PERIODS[period];
      return board.all(since, limit).map(({ userId, shifts, ms }) => ({ userId, shifts, seconds: Math.floor(ms / 1000) }));
    },
    dueReminders: afterMs => due.all(now() - afterMs).map(row => ({ ...row })),
    setReminded: (shiftId, reminded) => remind.run(reminded ? now() : null, shiftId),
    close: () => db.close()
  };
}
