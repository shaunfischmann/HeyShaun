import { test } from "node:test";
import assert from "node:assert/strict";
import { sayLines } from "./finale.ts";

test("two real words stack on phones", () => {
  assert.deepEqual(sayLines("Say hello!"), ["Say", "hello!"]);
});

test("never leaves a lone punctuation line", () => {
  assert.deepEqual(sayLines("Coucou !"), ["Coucou !"]);
});

test("single word", () => {
  assert.deepEqual(sayLines("Hello"), ["Hello"]);
});
