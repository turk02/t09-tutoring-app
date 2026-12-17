/**
 * Deployment storage extension. The exact tsconfig alias routes the existing
 * store contract here, including imports in jobs/API handlers. Locked kit files
 * stay untouched; the relative import retains their types and offline backend.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { io } from "next/cache";
import { BlobPreconditionFailedError, get, list, put } from "@vercel/blob";
import * as local from "../lib/store";
import type { Material, Profile, Session, SessionSummary } from "../lib/store";
export type * from "../lib/store";

export const isUuid = local.isUuid;
export const pageUrl = local.pageUrl;

function remote() {
  // The demo recorder deliberately sets DATA_DIR to an isolated local sandbox.
  if (process.env.DATA_DIR && process.env.VERCEL !== "1") return false;
  if (process.env.STORE_BACKEND === "blob") return true;
  if (process.env.VERCEL === "1") {
    throw new Error("Configure STORE_BACKEND=blob and connect private Blob storage before deploying.");
  }
  return false;
}

function root() {
  // Stable across deployments and devices. Preview builds cannot alter production.
  const namespace = process.env.STORE_NAMESPACE ?? (process.env.VERCEL_ENV === "preview" ? "preview" : "production");
  if (!/^[a-zA-Z0-9_-]+$/.test(namespace)) throw new Error("Invalid storage namespace");
  return `speaking-teen/v1/${namespace}/`;
}

const sessionPath = (id: string) => `${root()}sessions/${id}/session.json`;
function validatePage(id: string, n: number) {
  if (!isUuid(id) || !Number.isInteger(n) || n < 1 || n > 100) throw new Error("Invalid page");
}
const pagePath = (id: string, n: number) => `${root()}sessions/${id}/pages/page-${n}.jpg`;

function freshReadOptions() {
  return {
    access: "private" as const,
    useCache: false,
    // Compressed JSON responses have weak ETags (W/...), unsuitable for ifMatch.
    // Identity responses preserve the strong object ETag required by CAS writes.
    headers: { "accept-encoding": "identity" },
    // Also opt out of Next/React fetch deduplication for read-after-write/retries.
    // Blob's useCache flag bypasses its CDN, not framework request memoization.
    abortSignal: AbortSignal.timeout(30_000),
  };
}

async function readJson<T>(pathname: string): Promise<{ value: T; etag: string } | null> {
  // Blob authentication reads the clock before fetch. With Cache Components,
  // declare request-time IO before entering the SDK (including on Vercel builds).
  await io();
  // Private Blob's origin reads avoid stale CDN data immediately after a save.
  // Only a real 404 becomes null: auth/network errors must not look like data loss.
  const result = await get(pathname, freshReadOptions());
  if (!result) return null;
  if (result.statusCode !== 200 || !result.stream) throw new Error("Could not read saved data");
  return { value: await new Response(result.stream).json() as T, etag: result.blob.etag };
}

async function writeJson(pathname: string, value: unknown, etag?: string, overwrite = true) {
  return put(pathname, JSON.stringify(value), {
    access: "private", addRandomSuffix: false, allowOverwrite: overwrite,
    contentType: "application/json", cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {}),
  });
}

async function paths(prefix: string) {
  await io();
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs.map(blob => blob.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

export async function getProfile(): Promise<Profile | null> {
  if (!remote()) return local.getProfile();
  const saved = await readJson<Profile>(`${root()}profile.json`);
  return saved ? { ...saved.value, goal: saved.value.goal ?? "" } : null;
}

export async function saveProfile(profile: Profile) {
  if (!remote()) return local.saveProfile(profile);
  await writeJson(`${root()}profile.json`, profile);
}

export async function getSession(id: string): Promise<Session | null> {
  if (!isUuid(id)) return null;
  if (!remote()) return local.getSession(id);
  const saved = await readJson<Session>(sessionPath(id));
  if (!saved || saved.value.id !== id || !saved.value.material) return null;
  return saved.value;
}

export async function listSessions(): Promise<SessionSummary[]> {
  if (!remote()) return local.listSessions();
  const files = (await paths(`${root()}sessions/`)).filter(p => p.endsWith("/session.json"));
  const out: SessionSummary[] = [];
  // Bound remote reads even when a workspace has a long practice history.
  for (let offset = 0; offset < files.length; offset += 20) {
    const batch = await Promise.all(files.slice(offset, offset + 20).map(async file => {
      const id = file.split("/").at(-2)!;
      return getSession(id);
    }));
    for (const session of batch) {
      if (!session) continue;
      const { material } = session;
      if (!material.text && material.page_count === 0 && (material.status === "none" || material.status === "failed")) continue;
      out.push({ id: session.id, status: session.status, started_at: session.started_at, updated_at: session.updated_at, title: material.title });
    }
  }
  return out.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function createSession(input: { kind: Material["kind"]; title: string; text?: string | null; pageCount?: number }): Promise<Session> {
  if (!remote()) return local.createSession(input);
  const now = new Date().toISOString();
  const session: Session = {
    id: randomUUID(), status: "in_progress", started_at: now, updated_at: now,
    material: { kind: input.kind, title: input.title, text: input.text ?? null, page_count: input.pageCount ?? 0, status: "none", started_at: null, error: null, summary: null, key_ideas: [] },
    practice: { status: "none", started_at: null, error: null, questions: [] },
    answers: {},
    results: { status: "none", started_at: null, error: null, items: [], summary: null, next_steps: [] },
  };
  await writeJson(sessionPath(session.id), session, undefined, false);
  return session;
}

export async function updateSession(id: string, fn: (session: Session) => Session): Promise<Session> {
  if (!isUuid(id)) throw new Error("Session not found");
  if (!remote()) return local.updateSession(id, fn);
  for (let attempt = 0; attempt < 8; attempt++) {
    const saved = await readJson<Session>(sessionPath(id));
    if (!saved) throw new Error("Session not found");
    const next = fn(saved.value);
    if (next.id !== id) throw new Error("Cannot change session ID");
    next.updated_at = new Date().toISOString();
    try {
      // Compare-and-swap prevents one serverless instance erasing another's save.
      await writeJson(sessionPath(id), next, saved.etag);
      return next;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError) || attempt === 7) throw error;
    }
  }
  throw new Error("Saved practice changed. Please retry.");
}

export async function savePage(id: string, n: number, buf: Buffer) {
  validatePage(id, n);
  if (!remote()) return local.savePage(id, n, buf);
  await put(pagePath(id, n), buf, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "image/jpeg", cacheControlMaxAge: 60 });
}

export async function readPage(id: string, n: number): Promise<Buffer> {
  validatePage(id, n);
  if (!remote()) return local.readPage(id, n);
  await io();
  const result = await get(pagePath(id, n), freshReadOptions());
  if (!result?.stream) throw new Error("Page not found");
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

export async function pageCountOnDisk(id: string): Promise<number> {
  if (!isUuid(id)) return 0;
  if (!remote()) return local.pageCountOnDisk(id);
  return (await paths(`${root()}sessions/${id}/pages/`)).filter(p => /\/page-\d+\.jpg$/.test(p)).length;
}
