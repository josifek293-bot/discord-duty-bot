import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openStore } from "../src/store.js";

const MINUTE = 60_000, DAY = 24 * 60 * MINUTE;
function setup(path = ":memory:") {
  const clock = { now: 100 * DAY };
  return { clock, store: openStore(path, () => clock.now) };
}

test("a shift is measured and added to the total", () => {
  const { clock, store } = setup();
  assert.equal(store.start("a").changed, true);
  clock.now += 90 * MINUTE;
  assert.deepEqual(store.end("a"), { changed: true, seconds: 5400, totalSeconds: 5400 });
  store.start("a");
  clock.now += 30 * MINUTE;
  assert.equal(store.end("a").totalSeconds, 7200);
  assert.deepEqual(store.stats("a"), { shifts: 2, totalSeconds: 7200, startedAt: null });
});

test("a second click neither restarts nor ends a shift twice", () => {
  const { clock, store } = setup();
  const first = store.start("a");
  clock.now += MINUTE;
  assert.deepEqual(store.start("a"), { changed: false, startedAt: first.startedAt });
  assert.equal(store.countOnDuty(), 1);
  assert.equal(store.end("a").changed, true);
  assert.equal(store.end("a").changed, false);
  assert.equal(store.countOnDuty(), 0);
});

test("an old reminder cannot end a newer shift", () => {
  const { clock, store } = setup();
  store.start("a");
  clock.now += 121 * MINUTE;
  const [old] = store.dueReminders(120 * MINUTE);
  store.end("a");
  store.start("a");
  assert.equal(store.end("a", { shiftId: old.id }).changed, false);
  assert.equal(store.countOnDuty(), 1);
});

test("each shift is due for a reminder once, after the limit", () => {
  const { clock, store } = setup();
  store.start("a");
  clock.now += 119 * MINUTE;
  assert.equal(store.dueReminders(120 * MINUTE).length, 0);
  clock.now += MINUTE;
  const [shift] = store.dueReminders(120 * MINUTE);
  store.setReminded(shift.id, true);
  assert.equal(store.dueReminders(120 * MINUTE).length, 0);
  store.setReminded(shift.id, false);
  assert.equal(store.dueReminders(120 * MINUTE).length, 1);
});

test("the leaderboard respects the period and skips running shifts", () => {
  const { clock, store } = setup();
  store.start("old"); clock.now += 300 * MINUTE; store.end("old");
  clock.now += 10 * DAY;
  store.start("new"); clock.now += 60 * MINUTE; store.end("new");
  store.start("running"); clock.now += 500 * MINUTE;
  assert.deepEqual(store.leaderboard("week").map(row => row.userId), ["new"]);
  assert.deepEqual(store.leaderboard("month").map(row => row.userId), ["old", "new"]);
  assert.deepEqual(store.leaderboard("all", 1), [{ userId: "old", shifts: 1, seconds: 18000 }]);
});

test("a clock that moves backwards never gives negative time", () => {
  const { clock, store } = setup();
  store.start("a");
  clock.now -= MINUTE;
  assert.equal(store.end("a").seconds, 0);
});

test("a running shift survives a restart", () => {
  const folder = mkdtempSync(join(tmpdir(), "duty-"));
  try {
    const path = join(folder, "nested", "duty.sqlite");
    const first = setup(path);
    first.store.start("a");
    first.store.close();
    const second = setup(path);
    assert.equal(second.store.countOnDuty(), 1);
    second.store.close();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
