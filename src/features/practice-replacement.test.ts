import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire, Module } from "node:module";
import { frameworkQuestion } from "./framework";
import { syntheticFramework, syntheticFrameworkText } from "./framework-test-fixture";

test("a strategy refresh cannot erase a response saved by another tab while it was fetching", async () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const folder = await mkdtemp(path.join(tmpdir(), "practice-replacement-"));
  const require = createRequire(import.meta.url);
  const navigationPath = require.resolve("next/navigation");
  const originalNavigation = require.cache[navigationPath];
  try {
    // The Node regression exercises real actions/storage, not a mounted Next router.
    const navigation = new Module(navigationPath);
    navigation.exports = { redirect: () => { throw new Error("Unexpected redirect: replacement should be rejected first"); } };
    navigation.loaded = true;
    require.cache[navigationPath] = navigation;
    Object.assign(process.env, { DATA_DIR: folder, STORE_BACKEND: "local", GOOGLE_FRAMEWORK_DOCUMENT_ID: "replacement-test-copy", FRAMEWORK_TEST_SOURCE_URL: "http://127.0.0.1:9999/framework.txt" });
    delete process.env.VERCEL;
    delete process.env.GOOGLE_DOCS_CREDENTIALS_JSON;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    const { createSession, updateSession, getSession } = await import("./persistent-store");
    const { startFrameworkPractice } = await import("../app/sessions/[id]/practice/actions");
    const framework = syntheticFramework();
    for (const startedFlag of [true, false]) {
      const session = await createSession({ kind: "text", title: "Fictional regression test", text: "test" });
      const question = { ...frameworkQuestion(framework.strategies[0], 0), id: randomUUID(), check_status: "passed" as const, check_notes: null };
      await updateSession(session.id, s => ({ ...s, material: { ...s.material, status: "ready" }, practice: { ...s.practice, status: "ready", questions: [question] }, answers: { __focus: framework.strategies[0].id } }));
      let entered!: () => void;
      let release!: () => void;
      const fetching = new Promise<void>(resolve => { entered = resolve; });
      const gate = new Promise<void>(resolve => { release = resolve; });
      global.fetch = async () => { entered(); await gate; return new Response(syntheticFrameworkText()); };
      const form = new FormData(); form.set("focus", framework.strategies[1].id);
      const pending = startFrameworkPractice(session.id, form);
      await fetching;
      await updateSession(session.id, s => ({ ...s, answers: { ...s.answers, ...(startedFlag ? { __practice_started: "yes" } : {}), [question.id]: "Keep these exact words saved in the other tab" } }));
      release();
      await assert.rejects(pending, /This practice has started/);
      const saved = await getSession(session.id);
      assert.deepEqual(saved!.practice.questions, [question]);
      assert.equal(saved!.answers[question.id], "Keep these exact words saved in the other tab");
    }
  } finally {
    if (originalNavigation) require.cache[navigationPath] = originalNavigation; else delete require.cache[navigationPath];
    global.fetch = originalFetch; process.env = originalEnv; await rm(folder, { recursive: true, force: true });
  }
});
