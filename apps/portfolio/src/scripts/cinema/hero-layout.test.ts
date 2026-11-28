import { test } from "node:test";
import assert from "node:assert/strict";
import { heroLayout } from "./hero-layout.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

test("desktop 1440×900", () => {
  const l = heroLayout({ fw: 1440, fh: 900, h1: 186, h2: 106, billingH: 150, lbH: 50 });
  near(l.W, 1160);
  near(l.x0, 140);
  near(l.PH, 566.44);
  near(l.Y0, 283.8872);
  near(l.line2Top, 476.2472);
  near(l.portLeft, 433.9478);
  near(l.portTop, 61.1224);
  near(l.flareTop, 219.7256);
  near(l.haloSize, 764.694);
});

test("phone 390×844: the portrait grows and sits above the name", () => {
  const l = heroLayout({ fw: 390, fh: 844, h1: 58, h2: 33, billingH: 290, lbH: 46 });
  near(l.W, 358);
  near(l.x0, 16);
  near(l.PH, 370.5);
  near(l.Y0, 318.81);
  near(l.portTop, 70.93);
});
