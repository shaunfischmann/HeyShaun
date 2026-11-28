import { test } from "node:test";
import assert from "node:assert/strict";
import { chapterPose, risePose, parallaxY, planetRise } from "./poses.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("chapter waits deep and blurred below the fold", () => {
  const p = chapterPose(900, 900);
  near(p.z, -340);
  near(p.rotX, 30);
  near(p.blur, 10);
  near(p.opacity, 0.08);
  assert.equal("letterSpacing" in p, false); // spreading letters made titles wrap mid-flight
});

test("chapter is at rest once its top reaches 38% of the viewport", () => {
  const p = chapterPose(342, 900);
  near(p.z, 0);
  near(p.rotX, 0);
  near(p.blur, 0);
  near(p.opacity, 1);
});

test("chapter keeps flying toward the camera as it leaves", () => {
  const p = chapterPose(-405, 900);
  near(p.z, 160);
  near(p.rotX, -8);
  near(p.blur, 4);
  near(p.opacity, 0.15);
});

test("rise pose", () => {
  assert.deepEqual(risePose(900, 900), { y: 70, z: -160, rotX: 12, opacity: 0.12, atRest: false });
  assert.deepEqual(risePose(495, 900), { y: 0, z: 0, rotX: 0, opacity: 1, atRest: true });
});

test("parallax and planet", () => {
  assert.equal(parallaxY(1000, 200, 900, 0.1), -65);
  assert.equal(planetRise(900, 900), 180);
  assert.equal(planetRise(135, 900), 0);
});
