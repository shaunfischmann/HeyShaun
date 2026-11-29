import { test } from "node:test";
import assert from "node:assert/strict";
import { hzProgress, cardPose, cardYOffset, nearestCardIndex, labelAt, dateLabel } from "./timeline.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("progress", () => {
  assert.equal(hzProgress(0, 4000), 0);
  assert.equal(hzProgress(-2000, 4000), 0.5);
  assert.equal(hzProgress(-9000, 4000), 1);
  assert.equal(hzProgress(-10, 0), 0);
});

test("centred card is flat and sharp", () => {
  assert.deepEqual(cardPose(0, 30), { y: 30, z: 0, rotY: 0, opacity: 1, blur: 0, brightness: 1, hidden: false });
});

test("card one half-viewport away turns, recedes and softens", () => {
  const p = cardPose(1, 30);
  near(p.y, 18);
  near(p.z, -280);
  near(p.rotY, 24);
  near(p.opacity, 0.6175);
  near(p.blur, 1.8);
  near(p.brightness, 0.8);
});

test("far card is clamped", () => {
  const p = cardPose(-2, -30);
  near(p.y, -18);
  near(p.z, -448);
  near(p.rotY, -36);
  near(p.opacity, 0);
  near(p.blur, 5);
  near(p.brightness, 0.3);
  assert.equal(cardPose(3, 0).hidden, true);
});

test("alternating offsets, title cards on the rail", () => {
  assert.equal(cardYOffset(0, true), 0);
  assert.equal(cardYOffset(1, false), -30);
  assert.equal(cardYOffset(2, false), 30);
});

test("nearest card to the screen centre", () => {
  assert.equal(nearestCardIndex([500, 1000, 1500], -400, 1200), 1);
});

test("label falls back to the previous one", () => {
  assert.equal(labelAt(["1993", null, "2013"], 1, "1993"), "1993");
  assert.equal(labelAt(["1993", null, "2013"], 2, "1993"), "2013");
});

test("date labels", () => {
  assert.equal(dateLabel("2013-10", "en"), "October 2013");
  assert.equal(dateLabel("2013-10", "fr"), "octobre 2013");
  assert.equal(dateLabel("...", "en"), "· · ·");
});
