import { test } from "node:test";
import assert from "node:assert/strict";
import { heroCamera, heroProgress } from "./hero-camera.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("at rest", () => {
  assert.deepEqual(heroCamera(0, 0, 0), {
    rigZ: 0,
    rotX: 0,
    rotY: 0,
    frontOpacity: 1,
    backOpacity: 1,
    dustOpacity: 1,
    billingOpacity: 1,
    billingY: 0,
    fade: 0,
  });
});

test("end of the push-in", () => {
  const c = heroCamera(1, 1, -1);
  assert.equal(c.rigZ, 270);
  near(c.rotX, 8.2);
  assert.equal(c.rotY, 5.5);
  assert.equal(c.frontOpacity, 0);
  near(c.backOpacity, 0.2);
  assert.equal(c.dustOpacity, 0);
  assert.equal(c.billingOpacity, 0);
  assert.equal(c.billingY, -90);
  near(c.fade, 0.92);
});

test("halfway: FISCHMANN half faded, billing gone, no fade yet", () => {
  const c = heroCamera(0.5, 0, 0);
  assert.equal(c.rigZ, 236.25);
  assert.equal(c.frontOpacity, 0.5);
  assert.equal(c.billingOpacity, 0);
  assert.equal(c.fade, 0);
});

test("no letterbox bars: the camera only moves, turns and fades", () => {
  for (const p of [0, 0.5, 1]) assert.equal("letterbox" in heroCamera(p, 0, 0), false);
});

test("progress over the pinned distance", () => {
  assert.equal(heroProgress(0, 0, 1575, 900), 0);
  assert.equal(heroProgress(337.5, 0, 1575, 900), 0.5);
  assert.equal(heroProgress(2000, 0, 1575, 900), 1);
});
