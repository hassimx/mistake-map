import { test } from "node:test";
import assert from "node:assert/strict";
import { newMistake, retry, dueToday, addDays, isFixed, STEPS } from "../src/schedule.js";

const day = "2026-12-12";

test("adding days crosses months and years", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2027-02-27", 2), "2027-03-01");
});

test("a new mistake comes back tomorrow", () => {
  const m = newMistake({ topic: "t" }, day);
  assert.equal(m.next, "2026-12-13");
  assert.equal(m.step, 0);
});

test("right answers push it further out, a wrong one resets to tomorrow", () => {
  let m = newMistake({ topic: "t" }, day);
  m = retry(m, true, "2026-12-13");
  assert.equal(m.step, 1);
  assert.equal(m.next, addDays("2026-12-13", STEPS[1]));
  m = retry(m, false, "2026-12-16");
  assert.equal(m.step, 0);
  assert.equal(m.next, "2026-12-17");
  assert.equal(m.retries.length, 2);
});

test("after the last step it is fixed and never due", () => {
  let m = newMistake({ topic: "t" }, day);
  for (let i = 0; i < STEPS.length; i++) m = retry(m, true, day);
  assert.ok(isFixed(m));
  assert.equal(m.next, null);
  assert.deepEqual(dueToday([m], "2030-01-01"), []);
});

test("due list is oldest first", () => {
  const a = { ...newMistake({}, day), next: "2026-12-10" };
  const b = { ...newMistake({}, day), next: "2026-12-08" };
  const c = { ...newMistake({}, day), next: "2026-12-20" };
  assert.deepEqual(dueToday([a, b, c], "2026-12-12").map((m) => m.next), ["2026-12-08", "2026-12-10"]);
});
