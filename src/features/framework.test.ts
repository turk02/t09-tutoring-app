import assert from "node:assert/strict";
import { test } from "node:test";
import { checkMaterial } from "../lib/checks/material";
import { checkPractice } from "../lib/checks/practice";
import { gradeByApp } from "../lib/checks/grade";
import { defaultStrategyIds, domains, frameworkQuestion, strategies } from "./framework";

test("all 15 strategies yield valid open-ended scenarios across six domains", () => {
  assert.equal(strategies.length, 15);
  assert.equal(new Set(strategies.map(s => s.id)).size, 15);
  assert.equal(new Set(strategies.map(s => s.scenario)).size, 15);
  assert.equal(checkMaterial({ title: "Framework", summary: "Six domains", key_ideas: domains.map(d => ({ title: d, explanation: d })) }).ok, true);
  for (const strategy of strategies) {
    const q = frameworkQuestion(strategy, 0);
    const checked = checkPractice({ questions: [q] }, { count: 1, questionTypes: ["scenario"], keyIdeaIds: domains.map((_, i) => `k${i + 1}`) });
    assert.deepEqual(checked.problems, []);
    assert.deepEqual(checked.questions.flatMap(q => q.problems), []);
    assert.equal(q.choices, null);
    assert.equal(q.answer, strategy.choices[strategy.answer]);
    assert.equal(gradeByApp(q, "I hear how hard this has been for you."), null, "Own words must not be auto-graded like letter choices");
    assert.equal(gradeByApp(q, "")?.result, "skipped");
  }
});

test("the default practice set covers five distinct strategies", () => {
  assert.equal(defaultStrategyIds.length, 5);
  assert.equal(new Set(defaultStrategyIds).size, 5);
  assert.ok(defaultStrategyIds.every(id => strategies.some(s => s.id === id)));
});
