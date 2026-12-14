import test from "node:test";
import assert from "node:assert/strict";
import { linkedRange, scheduleLines } from "./scheduleLines.js";

const weeks = [false, true, true, false].map((bookable, index) => ({ index, bookable }));
const entries = [
  { id: "a", week: 1, beam: "ID1A3" },
  { id: "b", week: 1, beam: "ID1A3" },
  { id: "c", week: 2, beam: "ID3A" },
];

test("week links span all visible rows, including empty and reserved weeks", () => {
  const { bounds } = scheduleLines(weeks, { entries }, "ID1A3");
  assert.deepEqual(linkedRange(bounds, "week:0"), { first: 0, last: 0 });
  assert.deepEqual(linkedRange(bounds, "week:1"), { first: 1, last: 2 });
  assert.deepEqual(linkedRange(bounds, "week:2"), { first: 3, last: 3 });
  assert.deepEqual(linkedRange(bounds, "week:3"), { first: 4, last: 4 });
  assert.deepEqual(linkedRange(bounds, "booking:b", "week:3"), { first: 2, last: 4 });
  assert.deepEqual(linkedRange(bounds, "week:3", "booking:b"), { first: 2, last: 4 });
});

test("booking links follow reordered entries and require both endpoints on the active beamline", () => {
  const { bounds } = scheduleLines(weeks, { entries: [...entries].reverse() }, "ID1A3");
  assert.deepEqual(linkedRange(bounds, "booking:b"), { first: 1, last: 1 });
  assert.equal(linkedRange(bounds, "week:1", "booking:c"), null);
  assert.equal(linkedRange(bounds, "booking:deleted", "week:1"), null);
});
