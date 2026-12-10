import assert from "node:assert/strict";
import { test } from "node:test";
import { carryAttemptMetadata, isUsableScenario, matchesPracticeSet, practiceSetId } from "./practice-validation";
import { frameworkQuestion } from "./framework";
import { syntheticFramework } from "./framework-test-fixture";

test("a stale tab cannot submit responses against a replacement set", () => {
  const original = [{ id: "original-1" }, { id: "original-2" }];
  const current = [{ id: "replacement-1" }, { id: "replacement-2" }];
  assert.equal(matchesPracticeSet(original, practiceSetId(original)), true);
  assert.equal(matchesPracticeSet(current, practiceSetId(original)), false);
  assert.equal(matchesPracticeSet(current, null), false);
});

test("attempt history and no-hints settings survive replacement/submission without reusing old answers", () => {
  assert.deepEqual(carryAttemptMetadata({ __previous_session: "earlier", __no_hints: "yes", q1: "A", __reflection: "My saved reflection" }), { __previous_session: "earlier", __no_hints: "yes" });
  assert.deepEqual(carryAttemptMetadata({}), {});
});

test("flagged or incomplete provider questions offer recovery instead of an unanswerable quiz", () => {
  const valid = { ...frameworkQuestion(syntheticFramework().strategies[0], 0), id: "test", check_status: "passed" as const, check_notes: null };
  assert.equal(isUsableScenario(valid), true);
  assert.equal(isUsableScenario({ ...valid, prompt: "" }), false);
  assert.equal(isUsableScenario({ ...valid, choices: { A: "A hidden choice" } }), false);
  assert.equal(isUsableScenario({ ...valid, answer: "" }), false);
  assert.equal(isUsableScenario({ ...valid, check_status: "flagged" }), false);
  assert.equal(isUsableScenario({ ...valid, type: "multiple_choice" }), false);
});
