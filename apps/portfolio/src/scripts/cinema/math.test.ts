import { test } from "node:test";
import assert from "node:assert/strict";
import { clamp01, easeOutCubic, smoothstep, fitFontSize, gutter, heroNameWidth } from "./math.ts";

test("clamp01", () => {
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(0.4), 0.4);
  assert.equal(clamp01(3), 1);
});

test("easeOutCubic", () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(0.5), 0.875);
});

test("smoothstep", () => {
  assert.equal(smoothstep(0.25, 0.75, 0), 0);
  assert.equal(smoothstep(0.25, 0.75, 0.5), 0.5);
  assert.equal(smoothstep(0.25, 0.75, 1), 1);
});

test("fitFontSize scales the 100px measurement to the target width", () => {
  assert.equal(fitFontSize(500, 1160), 232);
});

test("gutter and heroNameWidth", () => {
  assert.equal(gutter(390), 16);
  assert.equal(gutter(1440), 40);
  assert.equal(heroNameWidth(390), 358);
  assert.equal(heroNameWidth(1440), 1160);
});
