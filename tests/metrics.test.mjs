import { test } from "node:test";
import assert from "node:assert/strict";
import {
  localDay,
  shift,
  week,
  stats,
  rangeError,
} from "../src/lib/metrics.mjs";
test("local midnight does not shift to the previous UTC date", () => {
  assert.equal(localDay(new Date(2026, 8, 4, 0, 1)), "2026-09-04");
});
test("Monday through Sunday even across years", () => {
  const days = week("2027-01-03");
  assert.equal(days[0], "2026-12-28");
  assert.equal(days[6], "2027-01-03");
  assert.equal(shift("2024-02-28", 1), "2024-02-29");
});
const blocks = [
  { startTime: "09:00", endTime: "10:30", completed: true },
  { startTime: "11:00", endTime: "11:45", completed: false },
];
test("adjacent blocks are allowed, overlaps are rejected", () => {
  assert.equal(rangeError("10:30", "11:00", blocks), "");
  for (const pair of [
    ["08:30", "09:01"],
    ["09:30", "10:00"],
    ["09:00", "12:00"],
    ["10:30", "11:30"],
  ])
    assert.ok(rangeError(...pair, blocks));
});
test("reject invalid or reversed ranges", () => {
  for (const pair of [
    ["09:00", "09:00"],
    ["10:00", "09:30"],
    ["23:00", "24:00"],
    ["23:70", "23:90"],
  ])
    assert.ok(rangeError(...pair, []));
});
test("completion rate counts tasks only and minutes count scheduled intervals", () => {
  assert.deepEqual(
    stats([{ checked: true }, { checked: false }, { checked: false }], blocks),
    { total: 3, done: 1, percent: 33, planned: 135, finished: 90 },
  );
  assert.equal(stats([], []).percent, 0);
});
