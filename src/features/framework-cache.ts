import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { io } from "next/cache";
import type { FrameworkSnapshot } from "./framework";
import { isFrameworkSnapshot } from "./framework-document";

function location(documentId: string) {
  const namespace = process.env.STORE_NAMESPACE ?? (process.env.VERCEL_ENV === "preview" ? "preview" : "production");
  if (!/^[a-zA-Z0-9_-]+$/.test(namespace)) throw new Error("Invalid storage namespace");
  const filename = `${createHash("sha256").update(documentId).digest("hex")}.json`;
  const blob = `speaking-teen/v1/${namespace}/framework-cache/${filename}`;
  const local = path.join(process.env.DATA_DIR ?? path.join(process.cwd(), "data"), "framework-cache", filename);
  return { blob, local, remote: process.env.STORE_BACKEND === "blob" && !(process.env.DATA_DIR && process.env.VERCEL !== "1") };
}
async function read(documentId: string) {
  await io();
  const target = location(documentId);
  if (target.remote) {
    const result = await get(target.blob, { access: "private", useCache: false, headers: { "accept-encoding": "identity" }, abortSignal: AbortSignal.timeout(15000) });
    if (!result) return null;
    if (result.statusCode !== 200 || !result.stream) throw new Error("Framework cache unavailable");
    const value: unknown = await new Response(result.stream).json();
    return isFrameworkSnapshot(value, documentId) ? { value, etag: result.blob.etag } : null;
  }
  try {
    const value: unknown = JSON.parse(await readFile(target.local, "utf8"));
    return isFrameworkSnapshot(value, documentId) ? { value, etag: "" } : null;
  } catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT" || error instanceof SyntaxError) return null; throw error; }
}
export async function readFrameworkCache(documentId: string) { return (await read(documentId))?.value ?? null; }

/** Persist only verified versions. Conditional writes prevent a slow refresh replacing a newer one. */
export async function saveFrameworkCache(snapshot: FrameworkSnapshot) {
  if (!isFrameworkSnapshot(snapshot, snapshot.documentId)) throw new Error("Unverified framework");
  const target = location(snapshot.documentId);
  for (let attempt = 0; attempt < 5; attempt++) {
    const previous = await read(snapshot.documentId);
    if (previous && previous.value.fetchedAt > snapshot.fetchedAt) return;
    if (target.remote) {
      try {
        await put(target.blob, JSON.stringify(snapshot), { access: "private", addRandomSuffix: false, allowOverwrite: !!previous, contentType: "application/json", cacheControlMaxAge: 60, ...(previous ? { ifMatch: previous.etag } : {}) });
        return;
      } catch (error) {
        if (attempt === 4 || (previous && !(error instanceof BlobPreconditionFailedError))) throw error;
      }
    } else {
      await mkdir(path.dirname(target.local), { recursive: true });
      const temporary = `${target.local}.${randomUUID()}.tmp`;
      await writeFile(temporary, JSON.stringify(snapshot), { mode: 0o600 });
      await rename(temporary, target.local); return;
    }
  }
}
