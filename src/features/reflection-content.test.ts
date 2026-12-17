import assert from "node:assert/strict";
import { test } from "node:test";
import { composeReflection, reflectionMailto, reflectionQuestions, withoutParentName } from "./reflection-content";
import { recentCompletedRounds } from "./round-history";
import type { Session } from "@/lib/store";

const words = "I want to hear what matters to you";
const question = "How might you adapt as your teen’s needs and your own needs evolve?";
test("a supportive three-sentence reflection quotes actual words, uses the name locally, and rejects verdicts", () => {
  const reflection = composeReflection("Sam", words, "you left room to explore their point of view", question, [words]);
  assert.match(reflection, /^Sam, you made time to invest in your relationship/);
  assert.match(reflection, /can be hard/);
  assert.match(reflection, /no single right response/);
  assert.equal(reflection.match(/[.!?]/g)?.length, 3);
  assert.match(composeReflection("", words, "you left room to listen", question, [words]), /^You made/);
  assert.throws(() => composeReflection("", "invented response", "you left room to listen", question, [words]));
  assert.throws(() => composeReflection("", words, "your response was correct", question, [words]));
  assert.throws(() => composeReflection("", words, "you frame the budget as a joint decision", "How might you adjust your tone when you and your teen both practice?", [words]), "A keyword match must not save a question that omits changing needs");
  for (const adaptation of reflectionQuestions) {
    const constrained = composeReflection("", words, "You frame the budget as a joint decision rather than a directive", adaptation, [words]);
    assert.ok(constrained.endsWith(adaptation));
    assert.ok(constrained.includes("you frame the budget"));
    assert.equal(constrained.match(/[.!?]/g)?.length, 3);
  }
  assert.equal(withoutParentName("Sam Rivera said Sam would listen to Rivera.", "Sam Rivera"), "[parent] said [parent] would listen to [parent].");
});

test("an editable selected-round email draft contains only that reflection and rejects recipient/header injection", () => {
  const reflection = "Only this selected reflection. A gentle question?";
  const href = reflectionMailto("parent@example.com", "My reflection", reflection);
  const query = new URLSearchParams(href.split("?")[1]);
  assert.equal(query.get("body"), reflection);
  assert.equal(query.get("subject"), "My reflection");
  assert.ok(!href.includes("another-round"));
  assert.ok(!href.includes("private-scenario-transcript"));
  assert.equal(new URLSearchParams(reflectionMailto("", "Edited subject", "Edited reflection").split("?")[1]).get("body"), "Edited reflection");
  assert.throws(() => reflectionMailto("a@example.com\r\nBcc:someone@example.com", "subject", reflection));
});

test("completed rounds are newest-completed first; later edits do not reorder or mutate prior reflections", () => {
  const round = (id: string, completed: string, reflection: string) => ({ id, status: "completed", started_at: "2026-01-01", answers: { __completed_at: completed, __ai_reflection: reflection } } as unknown as Session);
  const old = round("old", "2026-01-02", "Saved earlier reflection");
  const latest = round("latest", "2026-01-04", "Latest reflection");
  const before = JSON.stringify(old);
  const result = recentCompletedRounds([old, latest, round("middle", "2026-01-03", "Middle")], "old");
  assert.deepEqual(result.map(s => s.id), ["latest", "middle", "old"]);
  assert.equal(JSON.stringify(old), before);
  assert.equal(result.at(-1)!.answers.__ai_reflection, "Saved earlier reflection");
});
