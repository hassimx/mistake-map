import { test } from "node:test";
import assert from "node:assert/strict";
import { guessByWords } from "../src/kinds.js";
import { groups, grid } from "../src/patterns.js";

test("key words sort common descriptions", () => {
  assert.equal(guessByWords("I ran out of time on the last two"), "time");
  assert.equal(guessByWords("The question asked for the radius but I gave the diameter"), "misread");
  assert.equal(guessByWords("I didn't know the formula for a trapezoid"), "rule");
  assert.equal(guessByWords("Silly mistake, 7 + 8 is not 16"), "slip");
  assert.equal(guessByWords("Не успела дорешать"), "time");
  assert.equal(guessByWords("Забыла поменять знак неравенства"), "slip");
  assert.equal(guessByWords("Something else entirely"), null);
});

test("similar vectors are grouped, lonely ones are dropped", () => {
  const items = ["a", "b", "c"];
  const v = [[1, 0], [0.9, Math.sqrt(1 - 0.81)], [0, 1]];
  const g = groups(items, v, 0.8);
  assert.deepEqual(g, [["a", "b"]]);
});

test("map rows put topics with the most open mistakes first", () => {
  const fixed = (m) => m.done;
  const rows = grid([
    { topic: "x", kind: "slip" },
    { topic: "y", kind: "rule" }, { topic: "y", kind: "rule" },
    { topic: "y", kind: "slip", done: true }
  ], ["slip", "rule", "misread", "time"], fixed);
  assert.equal(rows[0].topic, "y");
  assert.deepEqual(rows[0].cells.rule, { open: 2, fixed: 0 });
  assert.deepEqual(rows[0].cells.slip, { open: 0, fixed: 1 });
});

import { sample } from "../src/sample.js";
import { dueToday, isFixed } from "../src/schedule.js";
import { KINDS } from "../src/kinds.js";

test("sample data is valid and has something to retry and something fixed", () => {
  const s = sample("2026-12-13");
  for (const m of s) {
    assert.ok(m.topic && m.problem && m.what);
    assert.ok(m.kind in KINDS);
  }
  assert.ok(dueToday(s, "2026-12-13").length > 0);
  assert.ok(s.some(isFixed));
});
