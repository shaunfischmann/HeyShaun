import { test } from "node:test";
import assert from "node:assert/strict";
import { fibonacciSphere, projectNode } from "./globe.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test("points sit on the unit sphere, first one near the top", () => {
  const pts = fibonacciSphere(29);
  assert.equal(pts.length, 29);
  for (const p of pts) near(Math.hypot(p.x, p.y, p.z), 1);
  near(pts[0].y, 1 - 1 / 29);
});

test("front node is big, opaque and sharp", () => {
  const n = projectNode({ x: 0, y: 0, z: 1 }, 0, 0, 100);
  near(n.x, 0);
  near(n.y, 0);
  near(n.scale, 1.39125);
  near(n.opacity, 1);
  near(n.blur, 0);
  near(n.depth, 1);
});

test("back node is small, dim and blurred", () => {
  const n = projectNode({ x: 0, y: 0, z: -1 }, 0, 0, 100);
  near(n.scale, (420 / 520) * 0.72);
  near(n.opacity, 0.42);
  near(n.blur, 1.92);
  near(n.depth, 0);
});

test("a quarter turn sends the +x node to the back", () => {
  near(projectNode({ x: 1, y: 0, z: 0 }, Math.PI / 2, 0, 100).depth, 0);
});
