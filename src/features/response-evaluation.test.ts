import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateParentResponse } from "./framework-coach";
import { syntheticFramework } from "./framework-test-fixture";
import { conversationCount, situationOnly } from "./conversation-setup";
import { customQuestions, completeOpenPractice } from "./open-practice";
import type { Session } from "@/lib/store";

test("1–5 conversation lengths end exactly on the selected count; default is three", () => {
  assert.equal(conversationCount(undefined), 3);
  for (const count of [1, 2, 3, 4, 5]) {
    const questions = customQuestions("Fictional curfew conversation", Array.from({ length: count }, (_, i) => String(i)));
    const session = { practice: { questions }, answers: {} } as unknown as Session;
    const answers = Object.fromEntries(questions.map(q => [q.id, "I hear you; our agreement still matters."]));
    assert.equal(completeOpenPractice(session, answers).results.items.length, count);
    delete answers[questions.at(-1)!.id];
    assert.throws(() => completeOpenPractice(session, answers));
  }
  for (const invalid of [0, 6, 1.5, "bad"]) assert.throws(() => conversationCount(invalid));
  assert.equal(situationOnly("Teen opening\n\nPractice focus: Secret strategy"), "Teen opening");
});

test("evaluation includes vetted grounding, exact response evidence and no names; rejects fabricated quotes/citations", async () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  const framework = syntheticFramework();
  const response = "I hear you, but our 10 o'clock agreement still stands.";
  const result = { strategyId: framework.strategies[0].id, evidence: "I hear you", need: 'Your teen may need to be heard; "I hear you" acknowledges them.', progress: "Keeping the agreement clear can move this forward without needing agreement.", revision: "", why: "", sourceId: "cdc-independence" };
  try {
    Object.assign(process.env, { REFLECTION_AI_PROVIDER: "groq", GROQ_API_KEY: "fictional-unit-key" });
    global.fetch = async (_url, options) => {
      const body = JSON.parse(String(options!.body));
      const input = JSON.parse(body.messages[1].content);
      assert.equal(body.response_format.json_schema.schema.properties.evidence.type, "string");
      assert.equal(input.expertGuidance.length, 3);
      assert.equal(input.framework.revision, framework.revision);
      assert.equal(input.selectedPracticeFocus.id, framework.strategies[0].id);
      assert.ok(!JSON.stringify(input.conversation).includes("FictionalParent"));
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(result) } }] });
    };
    const context = { name: "FictionalParent", situation: "FictionalParent is waiting after curfew.", prompt: "What do you say?", responses: [response], focus: framework.strategies[0].id };
    const feedback = await evaluateParentResponse(framework, context);
    assert.equal(feedback.provider, "groq");
    assert.equal(feedback.revision, "");
    assert.match(feedback.source.url, /^https:\/\/www.cdc.gov/);
    const originalNeed = result.need;
    result.evidence = "?"; result.need = "Your teen may need clarification."; result.why = "A stray explanation without a revision.";
    const brief = await evaluateParentResponse(framework, { ...context, responses: ["?"] });
    assert.equal(brief.evidence, "?");
    assert.equal(brief.why, "");
    result.evidence = response.repeat(5);
    result.need = "N".repeat(590);
    const long = await evaluateParentResponse(framework, { ...context, responses: [result.evidence] });
    assert.equal(long.need.length, 590);
    assert.ok(long.evidence.length <= 160);
    result.need = originalNeed; result.why = "";
    result.evidence = "invented quote";
    await assert.rejects(evaluateParentResponse(framework, context));
    result.evidence = "I hear you"; result.sourceId = "invented-study";
    await assert.rejects(evaluateParentResponse(framework, context));
    process.env.REFLECTION_AI_PROVIDER = "framework";
    await assert.rejects(evaluateParentResponse(framework, context), /not configured/);
  } finally { global.fetch = originalFetch; process.env = originalEnv; }
});
