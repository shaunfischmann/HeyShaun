import { test } from "node:test";
import assert from "node:assert/strict";
import { LANES, splitLanes, laneOffset, tiltFor } from "./drift.ts";

test("artworks deal into front, mid and back lanes in turn", () => {
  assert.deepEqual(splitLanes([0, 1, 2, 3, 4, 5, 6]), { front: [0, 3, 6], mid: [1, 4], back: [2, 5] });
});

test("front lane moves most with scroll", () => {
  const o = laneOffset(1000, 600, 900, LANES.front);
  assert.ok(Math.abs(o.x - 238) < 1e-9, String(o.x));
  assert.ok(Math.abs(o.y - -42.5) < 1e-9, String(o.y));
});

test("tilt follows the pointer", () => {
  assert.deepEqual(tiltFor(1, 0), { rx: 6, ry: 8 });
  assert.deepEqual(tiltFor(0.5, 0.5), { rx: 0, ry: 0 });
});

test("fillLane repeats a short lane so one copy is wide enough to loop", async () => {
  const { fillLane } = await import("./drift.ts");
  assert.deepEqual(fillLane(["a", "b", "c"], 7), ["a", "b", "c", "a", "b", "c", "a"]);
  assert.deepEqual(fillLane(["a", "b"], 1), ["a", "b"]);
  assert.deepEqual(fillLane([], 5), []);
});
