import { test } from "node:test";
import assert from "node:assert/strict";
import { makeStars, starScreenY } from "./stars.ts";

test("one star per 4000px², rounded", () => {
  assert.equal(makeStars(1440, 900).length, 324);
});

test("8% of stars are big: rand below 0.08 makes a big, faster-parallax star", () => {
  const s = makeStars(100, 80, () => 0.05);
  assert.equal(s.length, 2);
  for (const star of s) {
    assert.equal(star.d, 0.08);
    assert.ok(star.r >= 0.9 && star.r <= 1.6);
  }
});

test("screen y wraps inside the viewport", () => {
  assert.equal(starScreenY({ y: 10, d: 0.1 }, 200, 100), 90);
  assert.equal(starScreenY({ y: 50, d: 0.02 }, 0, 100), 50);
});
