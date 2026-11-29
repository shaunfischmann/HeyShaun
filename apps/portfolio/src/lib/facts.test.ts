import { test } from "node:test";
import assert from "node:assert/strict";
import { yearsSince, APIMO_START } from "./facts.ts";

test("full years since a start date, counting a year only once its anniversary has passed", () => {
  assert.equal(yearsSince(APIMO_START, new Date("2026-09-30T12:00:00Z")), 12);
  assert.equal(yearsSince(APIMO_START, new Date("2026-10-01T12:00:00Z")), 13);
  assert.equal(yearsSince(APIMO_START, new Date("2026-11-29T12:00:00Z")), 13);
  assert.equal(yearsSince(APIMO_START, new Date("2027-10-02T12:00:00Z")), 14);
});

test("Apimo start is October 2013", () => {
  assert.equal(APIMO_START.getUTCFullYear(), 2013);
  assert.equal(APIMO_START.getUTCMonth(), 9);
});
