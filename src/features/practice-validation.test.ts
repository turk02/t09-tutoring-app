import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesPracticeSet, practiceSetId } from "./practice-validation";

test("a stale tab cannot submit responses against a replacement set", () => {
  const original = [{ id: "original-1" }, { id: "original-2" }];
  const current = [{ id: "replacement-1" }, { id: "replacement-2" }];
  assert.equal(matchesPracticeSet(original, practiceSetId(original)), true);
  assert.equal(matchesPracticeSet(current, practiceSetId(original)), false);
  assert.equal(matchesPracticeSet(current, null), false);
});
