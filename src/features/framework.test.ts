import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPractice } from "../lib/checks/practice";
import { gradeByApp } from "../lib/checks/grade";
import { domains, frameworkQuestion } from "./framework";
import { isFrameworkSnapshot, parseFrameworkText } from "./framework-document";
import { syntheticFramework, syntheticFrameworkText } from "./framework-test-fixture";

test("only verified source text supplies fifteen strategies, introductions and six domain groups", () => {
  const f = syntheticFramework();
  assert.equal(f.strategies.length, 15);
  assert.equal(new Set(f.strategies.map(s => s.id)).size, 15);
  assert.equal(new Set(f.strategies.map(s => s.domain)).size, 6);
  assert.equal(f.domainIntroductions.Connect, "Test introduction for Connect.");
  assert.match(f.introduction, /Synthetic test document/);
  assert.ok(!f.strategies.at(-1)!.text.includes("Test conclusion"));
  assert.equal(isFrameworkSnapshot(f, "another-document"), false);
  assert.equal(isFrameworkSnapshot({ ...f, text: "tampered" }, f.documentId), false);
  assert.equal(isFrameworkSnapshot(f, f.documentId), true);
  assert.throws(() => parseFrameworkText("<html>Sign in to Google</html>", "test"));
  assert.throws(() => parseFrameworkText(syntheticFrameworkText().replace("15. Sample", "Sample"), "test"));
});

test("source body edits update teaching content and revision without changing strategy identities", () => {
  const first = syntheticFramework();
  const next = parseFrameworkText(syntheticFrameworkText("Edited live version"), first.documentId);
  assert.notEqual(first.revision, next.revision);
  assert.deepEqual(first.strategies.map(s => s.id), next.strategies.map(s => s.id));
  assert.match(next.strategies[0].text, /Edited live version/);
});

test("live strategies create valid open-ended everyday and difficult practice, without letter grading", () => {
  const strategies = syntheticFramework().strategies;
  const questions = strategies.slice(0, 5).map(frameworkQuestion);
  assert.equal(new Set(questions.map(q => q.prompt)).size, 5);
  for (let rotation = 0; rotation < 5; rotation++) {
    const situations = strategies.slice(0, 5).map((s, i) => frameworkQuestion(s, (i + rotation) % 5).prompt.split("\n\n")[0]);
    assert.equal(new Set(situations).size, 5, "Every rotated round covers five distinct situations, regardless of focus");
    assert.ok(situations.some(s => s.includes("video")) && situations.some(s => s.includes("10:25")), "Every round contains everyday and difficult conversations");
  }
  assert.ok(!frameworkQuestion(strategies[0], 0).prompt.includes(strategies[0].title), "Focus must not leak into the initial scene");
  assert.equal(frameworkQuestion(strategies[0], 0).prompt, frameworkQuestion(strategies[1], 0).prompt, "The scene does not coach the parent toward the selected strategy");
  assert.equal(frameworkQuestion(strategies[0], 0).explanation, strategies[0].text, "Strategy grounding remains available server-side");
  for (const q of questions) {
    const checked = checkPractice({ questions: [q] }, { count: 1, questionTypes: ["scenario"], keyIdeaIds: domains.map((_, i) => `k${i + 1}`) });
    assert.deepEqual(checked.problems, []);
    assert.deepEqual(checked.questions.flatMap(q => q.problems), []);
    assert.equal(q.choices, null);
    assert.equal(gradeByApp(q, "Tell me more about your point of view."), null);
  }
});
