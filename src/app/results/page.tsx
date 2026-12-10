import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession, listSessions, type Session } from "@/lib/store";
import { recentCompletedRounds } from "@/features/round-history";
import { ButtonLink, PageShell } from "@/components/ui";

export default function SavedResultsPage() {
  return <Suspense fallback={<PageShell title="Results"><p>Opening saved rounds…</p></PageShell>}><SavedResults /></Suspense>;
}
async function SavedResults() {
  await connection();
  const saved = (await listSessions()).filter(s => s.status === "completed");
  const rounds: Session[] = [];
  for (let offset = 0; offset < saved.length; offset += 20) {
    const batch = await Promise.all(saved.slice(offset, offset + 20).map(s => getSession(s.id)));
    rounds.push(...batch.filter((s): s is Session => s !== null));
  }
  const round = recentCompletedRounds(rounds, "", 1)[0];
  if (round) redirect(`/sessions/${round.id}/results`);
  return <PageShell title="Results"><p className="mb-4">Your completed rounds will be saved here.</p><ButtonLink href="/sessions/new">Explore Knowledge</ButtonLink></PageShell>;
}
