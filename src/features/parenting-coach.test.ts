import assert from "node:assert/strict";
import { test } from "node:test";
import { parentingCoachPrompt, parentingFeedback } from "./parenting-coach";
import { savedFeedback } from "./response-feedback";

test("direct parenting coach uses the requested prompt and paired exchanges, not framework rubrics or name", async () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  try {
    Object.assign(process.env, { REFLECTION_AI_PROVIDER: "groq", GROQ_API_KEY: "test-key", GROQ_MODEL: "openai/gpt-oss-20b", GROQ_PARENTING_MODEL: "openai/gpt-oss-120b" });
    const text = "Saying ‘I hear you’ gives your teen room to explain while keeping the curfew clear. You could talk tomorrow about a plan for texting.";
    global.fetch = async (url, init) => {
      assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
      const request = JSON.parse(String(init?.body));
      assert.equal(request.model, "openai/gpt-oss-120b", "Coaching can use a larger model without changing framework next-step generation");
      assert.equal(request.reasoning_effort, "low");
      assert.ok(request.messages[0].content.startsWith(parentingCoachPrompt));
      assert.equal(request.response_format, undefined, "Natural prose, not a forced rubric/schema");
      const input = JSON.parse(request.messages[1].content);
      assert.deepEqual(Object.keys(input), ["conversation"]);
      assert.deepEqual(input.conversation, [{ situation: "Late curfew", prompt: "Why is this a big deal, [parent]?", response: "I hear you. Our agreement still matters." }]);
      assert.ok(!JSON.stringify(request).includes("FictionalParent"));
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: text } }] });
    };
    const feedback = await parentingFeedback("FictionalParent", [{ situation: "Late curfew", prompt: "Why is this a big deal, FictionalParent?", response: "I hear you. Our agreement still matters." }]);
    assert.equal(feedback.text, text);
    assert.equal(feedback.provider, "groq");
    assert.deepEqual(savedFeedback({ __feedback_q: JSON.stringify(feedback) }, "q"), feedback);
    global.fetch = async () => Response.json({ choices: [{ finish_reason: "length", message: { content: "Incomplete" } }] });
    await assert.rejects(parentingFeedback("", [{ situation: "Late", prompt: "Why?", response: "Let's talk." }]), /did not finish/);
  } finally { global.fetch = originalFetch; process.env = originalEnv; }
});

test("direct coach never substitutes a framework/mock response and does not log provider or parent text", async () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  const originalWarn = console.warn;
  const warnings: unknown[][] = [];
  try {
    process.env.REFLECTION_AI_PROVIDER = "framework";
    global.fetch = async () => { throw new Error("No request allowed"); };
    await assert.rejects(parentingFeedback("", [{ situation: "Late", prompt: "Why?", response: "Let's talk." }]), /not configured/);
    Object.assign(process.env, { REFLECTION_AI_PROVIDER: "groq", GROQ_API_KEY: "test-key" });
    console.warn = (...args) => { warnings.push(args); };
    global.fetch = async () => new Response("Private provider output", { status: 429, headers: { "x-request-id": "fictional-id" } });
    await assert.rejects(parentingFeedback("", [{ situation: "Late", prompt: "Why?", response: "Private parent words" }]), /temporarily unavailable/);
    assert.deepEqual(warnings, [["speaking_teen_parenting_coach_failure", { provider: "groq", status: 429, requestId: "fictional-id" }]]);
  } finally { global.fetch = originalFetch; process.env = originalEnv; console.warn = originalWarn; }
});

test("optional OpenAI coaching uses the same direct prompt without storing provider responses", async () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  try {
    Object.assign(process.env, { REFLECTION_AI_PROVIDER: "openai", OPENAI_API_KEY: "test-key" });
    global.fetch = async (url, init) => {
      assert.equal(url, "https://api.openai.com/v1/responses");
      const request = JSON.parse(String(init?.body));
      assert.equal(request.store, false);
      assert.ok(request.instructions.startsWith(parentingCoachPrompt));
      assert.deepEqual(JSON.parse(request.input).conversation.map((e: { response: string }) => e.response), ["First response", "Second response"]);
      return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "Gentle advice about your two conversations." }] }] });
    };
    assert.equal((await parentingFeedback("", [
      { situation: "First scene", prompt: "First opener", response: "First response" },
      { situation: "Second scene", prompt: "Second opener", response: "Second response" },
    ])).provider, "openai");
  } finally { global.fetch = originalFetch; process.env = originalEnv; }
});
