import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getLiveFramework } from "./live-framework";
import { frameworkNextStep } from "./framework-fallback";
import { syntheticFrameworkText } from "./framework-test-fixture";

test("every request refreshes; edited test source changes learning and guidance; outages retain only last verified source", async () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const folder = await mkdtemp(path.join(tmpdir(), "framework-unit-"));
  let text = syntheticFrameworkText();
  let fail = true;
  let calls = 0;
  try {
    process.env.DATA_DIR = folder;
    process.env.GOOGLE_FRAMEWORK_DOCUMENT_ID = "isolated-test-copy";
    process.env.FRAMEWORK_TEST_SOURCE_URL = "http://127.0.0.1:9999/framework.txt";
    delete process.env.VERCEL;
    delete process.env.GOOGLE_DOCS_CREDENTIALS_JSON;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    global.fetch = async (url, options) => {
      calls++;
      assert.equal(String(url), process.env.FRAMEWORK_TEST_SOURCE_URL);
      assert.equal(options?.cache, "no-store");
      return fail ? new Response("unavailable", { status: 503 }) : new Response(text);
    };
    assert.equal((await getLiveFramework()).snapshot, null, "No verified version must not invent guidance");
    fail = false;
    const a = await getLiveFramework();
    assert.equal(a.stale, false);
    const stepA = frameworkNextStep(a.snapshot!, "A test situation");
    text = syntheticFrameworkText("Edited without restart");
    const b = await getLiveFramework();
    const stepB = frameworkNextStep(b.snapshot!, "A test situation");
    assert.match(b.snapshot!.strategies[0].text, /Edited without restart/);
    assert.notEqual(stepA.step, stepB.step);
    assert.match(stepB.why, /Edited without restart/);
    fail = true;
    const c = await getLiveFramework();
    assert.equal(c.stale, true);
    assert.equal(c.snapshot!.revision, b.snapshot!.revision);
    fail = false; text = "a malformed refresh";
    assert.equal((await getLiveFramework()).snapshot!.revision, b.snapshot!.revision, "Malformed refreshes cannot poison verified cache");
    fail = true; process.env.GOOGLE_FRAMEWORK_DOCUMENT_ID = "another-test-copy";
    assert.equal((await getLiveFramework()).snapshot, null, "Do not fall back across documents");
    assert.equal(calls, 6);
  } finally { global.fetch = originalFetch; process.env = originalEnv; await rm(folder, { recursive: true, force: true }); }
});
