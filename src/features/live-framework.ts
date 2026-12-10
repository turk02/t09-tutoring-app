import "server-only";
import { GoogleAuth } from "google-auth-library";
import { io } from "next/cache";
import { FRAMEWORK_DOCUMENT_ID, type FrameworkState } from "./framework";
import { parseFrameworkDocument, parseFrameworkText, type GoogleDocument } from "./framework-document";
import { readFrameworkCache, saveFrameworkCache } from "./framework-cache";

export function frameworkDocumentId() { return process.env.GOOGLE_FRAMEWORK_DOCUMENT_ID ?? FRAMEWORK_DOCUMENT_ID; }

/** Called at request time on Information, guidance, and reflection requests. No TTL/redeploy dependency. */
export async function getLiveFramework(): Promise<FrameworkState> {
  await io();
  const documentId = frameworkDocumentId();
  if (!/^[A-Za-z0-9_-]+$/.test(documentId)) return { snapshot: null, stale: true };
  const fetchedAt = new Date().toISOString();
  try {
    const raw = process.env.GOOGLE_DOCS_CREDENTIALS_JSON ?? process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    // A local, explicitly isolated test copy can change without restarting the app.
    const testSource = process.env.VERCEL !== "1" && documentId !== FRAMEWORK_DOCUMENT_ID ? process.env.FRAMEWORK_TEST_SOURCE_URL : undefined;
    if (testSource) {
      const url = new URL(testSource);
      if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !["http:", "https:"].includes(url.protocol)) throw new Error("Test sources must be local");
    }
    if (!raw || testSource) {
      const url = testSource ?? `https://docs.google.com/document/d/${documentId}/export?format=txt`;
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000), headers: { "Cache-Control": "no-cache" } });
      if (!response.ok) throw new Error("Framework refresh unavailable");
      const snapshot = parseFrameworkText(await response.text(), documentId, fetchedAt);
      await saveFrameworkCache(snapshot).catch(() => undefined);
      return { snapshot, stale: false };
    }
    const credentials = JSON.parse(raw);
    // The official client supports a service-account key or an authorized_user refresh-token JSON.
    const auth = new GoogleAuth({ credentials, scopes: ["https://www.googleapis.com/auth/documents.readonly"] });
    const token = await auth.getAccessToken();
    if (!token) throw new Error("Google authorization unavailable");
    const response = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}?includeTabsContent=true`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Framework refresh unavailable");
    const document = await response.json() as GoogleDocument;
    if (document.documentId !== documentId) throw new Error("Unexpected framework document");
    const snapshot = parseFrameworkDocument(document, documentId, fetchedAt);
    // A storage outage must not hide a successfully authenticated current read.
    await saveFrameworkCache(snapshot).catch(() => undefined);
    return { snapshot, stale: false };
  } catch {
    const snapshot = await readFrameworkCache(documentId).catch(() => null);
    return { snapshot, stale: true };
  }
}
