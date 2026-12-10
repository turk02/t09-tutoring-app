import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/ui";
import { getSession, listSessions, type Session } from "@/lib/store";
import { OpenPracticeResults } from "@/features/OpenPracticeResults";
import { recentCompletedRounds } from "@/features/round-history";
import { usesExternalAI } from "@/features/coach-config";

export const metadata: Metadata = { title: "Results and reflections" };
export default function ResultsPage({ params }: PageProps<"/sessions/[id]/results">) {
  return <Suspense fallback={<PageShell title="Results"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Results id={id} />)}</Suspense>;
}
async function Results({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.status !== "completed") redirect(`/sessions/${id}/practice`);
  const saved = (await listSessions()).filter(s => s.status === "completed");
  const rounds: Session[] = [session];
  for (let offset = 0; offset < saved.length; offset += 20) {
    const batch = await Promise.all(saved.slice(offset, offset + 20).filter(s => s.id !== id).map(s => getSession(s.id)));
    rounds.push(...batch.filter((s): s is Session => s !== null));
  }
  return <div data-step="results-summary"><OpenPracticeResults session={session} rounds={recentCompletedRounds(rounds, id)} externalAI={usesExternalAI()} /></div>;
}
