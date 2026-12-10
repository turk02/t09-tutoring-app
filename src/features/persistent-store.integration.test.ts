/** Opt-in integration test against a real private Blob store, in a disposable namespace. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { del, list } from "@vercel/blob";
import * as store from "./persistent-store";

test("private Blob preserves profiles, concurrent session updates, reflections, and page bytes", {
  skip: process.env.RUN_STORAGE_INTEGRATION !== "1",
}, async () => {
  const namespace = `verify-${randomUUID()}`;
  process.env.STORE_NAMESPACE = namespace;
  process.env.STORE_BACKEND = "blob";
  delete process.env.DATA_DIR;
  const prefix = `speaking-teen/v1/${namespace}/`;
  try {
    assert.equal(await store.getProfile(), null);
    const profile = { learnerName: "Sample parent", persona: "parent", goal: "Listen", topic: "Speaking Teen", level: "intermediate", createdAt: new Date().toISOString() };
    await store.saveProfile(profile);
    assert.deepEqual(await store.getProfile(), profile);
    // Real framework text is large enough for Blob's origin to compress its GET
    // response. The adapter must still use a strong ETag for conditional writes.
    const session = await store.createSession({ kind: "text", title: "Storage verification", text: "Sample framework. ".repeat(1500) });
    // Mirror a job's repeated read/write cycle within one invocation.
    await store.updateSession(session.id, s => ({ ...s, material: { ...s.material, status: "working" } }));
    await store.updateSession(session.id, s => ({ ...s, material: { ...s.material, status: "ready", summary: "Framework read." } }));
    assert.equal((await store.getSession(session.id))!.material.status, "ready");
    await Promise.all(Array.from({ length: 4 }, (_, n) => store.updateSession(session.id, s => ({ ...s, answers: { ...s.answers, [`answer-${n}`]: String(n) } }))));
    const updated = await store.getSession(session.id);
    assert.equal(Object.keys(updated!.answers).length, 4, "Concurrent writers must not lose answers");
    await store.updateSession(session.id, s => ({ ...s, status: "completed", answers: { ...s.answers, __reflection: "Pause and listen first." }, results: { ...s.results, status: "ready", summary: "Practice complete." } }));
    assert.equal((await store.getSession(session.id))!.answers.__reflection, "Pause and listen first.");
    assert.equal((await store.getSession(session.id))!.results.summary, "Practice complete.");
    assert.equal((await store.listSessions())[0].id, session.id);
    const page = Buffer.from("sample page bytes");
    await store.savePage(session.id, 1, page);
    assert.deepEqual(await store.readPage(session.id, 1), page);
    assert.equal(await store.pageCountOnDisk(session.id), 1);
    assert.equal(await store.getSession("invalid-id"), null);
    assert.equal(await store.getSession(randomUUID()), null);
    await assert.rejects(store.updateSession(randomUUID(), s => s), /Session not found/);
  } finally {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor });
      if (page.blobs.length) await del(page.blobs.map(blob => blob.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
});
