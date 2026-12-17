import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/ui";
import { getSession } from "@/lib/store";
import { OpenPracticeResults } from "@/features/OpenPracticeResults";
import { usesExternalAI } from "@/features/coach-config";

export const metadata: Metadata = { title: "Results and reflections" };
export default function ResultsPage({ params }: PageProps<"/sessions/[id]/results">) {
  return <Suspense fallback={<PageShell title="Results"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Results id={id} />)}</Suspense>;
}
async function Results({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.status !== "completed") redirect(`/sessions/${id}/practice`);
  return <div data-step="results-summary"><OpenPracticeResults session={session} externalAI={usesExternalAI()} /></div>;
}
