import { test } from "node:test";
import assert from "node:assert/strict";
import en from "@heyshaun/utils/translations/en.json" with { type: "json" };
import fr from "@heyshaun/utils/translations/fr.json" with { type: "json" };

const keys = (o: object, p = ""): string[] =>
  Object.entries(o)
    .flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`]))
    .sort();

test("en.json and fr.json have exactly the same keys", () => {
  assert.deepEqual(keys(fr), keys(en));
});
