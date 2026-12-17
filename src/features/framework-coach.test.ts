import assert from "node:assert/strict";
import { test } from "node:test";
import { nextStep, reflectOnRound } from "./framework-coach";
import { coachingProvider } from "./coach-config";
import { syntheticFramework } from "./framework-test-fixture";

test("Groq and OpenAI stay server-side, redact names, validate real response quotes, and never silently switch to a paid provider", async () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const originalWarn = console.warn;
  const framework = syntheticFramework();
  const context = { name: "Sample Parent", situation: "Sample Parent and their teen discuss a routine", prompt: "What would you say?", responses: ["I want to listen first"] };
  let calls = 0;
  try {
    process.env.REFLECTION_AI_PROVIDER = "groq";
    delete process.env.GROQ_API_KEY;
    process.env.OPENAI_API_KEY = "unit-openai-not-a-secret";
    assert.equal(coachingProvider(), "framework", "An explicitly selected free provider must not silently use a paid key");
    global.fetch = async () => { throw new Error("No external request allowed"); };
    const fallback = await reflectOnRound(framework, context);
    assert.equal(fallback.provider, "framework");
    assert.match(fallback.text, /I want to listen first/);
    assert.equal((await nextStep(framework, context)).provider, "framework");
    const punctuated = { ...framework, strategies: framework.strategies.map(s => ({ ...s, title: `${s.title}?` })) };
    assert.equal((await reflectOnRound(punctuated, context)).provider, "framework", "A maintained title with punctuation must still produce a three-sentence reflection");
    process.env.GROQ_API_KEY = "unit-groq-not-a-secret";
    global.fetch = async (url, init) => {
      calls++;
      assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
      const request = JSON.parse(String(init?.body));
      assert.equal(request.model, "openai/gpt-oss-20b", "Use a model available to the verified free account, not enterprise-only Llama");
      assert.equal(request.response_format.type, "json_schema");
      assert.equal(request.response_format.json_schema.strict, true);
      assert.equal(request.reasoning_effort, "low");
      assert.ok(!request.messages[1].content.includes("Sample Parent"));
      assert.ok(request.messages[1].content.includes(framework.revision));
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ strategyId: framework.strategies[0].id, step: "Try one concrete test step.", why: "The current test source supports it." }) } }] });
    };
    assert.equal((await nextStep(framework, context)).provider, "groq");
    const warnings: unknown[][] = [];
    console.warn = (...args: unknown[]) => { warnings.push(args); };
    global.fetch = async () => new Response("private provider body must never be logged", { status: 401, headers: { "x-request-id": "test-request-id" } });
    await assert.rejects(nextStep(framework, context), /temporarily unavailable/);
    assert.deepEqual(warnings, [["speaking_teen_coach_http_failure", { provider: "groq", purpose: "guidance", status: 401, code: "unknown", field: undefined, requestId: "test-request-id" }]]);
    assert.ok(!JSON.stringify(warnings).includes("private provider body"));
    assert.ok(!JSON.stringify(warnings).includes("Sample Parent"));
    assert.ok(!JSON.stringify(warnings).includes("unit-groq"));
    process.env.REFLECTION_AI_PROVIDER = "openai";
    global.fetch = async (url, init) => {
      calls++;
      assert.equal(url, "https://api.openai.com/v1/responses");
      const request = JSON.parse(String(init?.body));
      assert.equal(request.store, false);
      assert.ok(!request.input.includes("Sample Parent"));
      assert.ok(JSON.parse(request.input).framework.text.includes("A private test copy"), "Include the complete source, not only strategy snippets");
      return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({ strategyId: framework.strategies[0].id, excerpt: "I want to listen first", observation: "you have room to explore the other perspective", question: "How might you adapt as your teen’s needs and your own needs evolve?" }) }] }] });
    };
    const reflected = await reflectOnRound(framework, context);
    assert.equal(reflected.provider, "openai");
    assert.match(reflected.text, /^Sample Parent, you made time/);
    assert.equal(calls, 2);
  } finally { global.fetch = originalFetch; console.warn = originalWarn; process.env = originalEnv; }
});
