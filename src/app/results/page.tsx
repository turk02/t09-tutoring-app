import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { listSessions } from "@/lib/store";
import { ButtonLink, PageShell } from "@/components/ui";

export default function SavedResultsPage() {
  return <Suspense fallback={<PageShell title="Results"><p>Opening saved rounds…</p></PageShell>}><SavedResults /></Suspense>;
}
async function SavedResults() {
  await connection();
  const round = (await listSessions()).find(s => s.status === "completed");
  if (round) redirect(`/sessions/${round.id}/results`);
  return <PageShell title="Results"><p className="mb-4">Your completed rounds will be saved here.</p><ButtonLink href="/sessions/new">Explore Knowledge</ButtonLink></PageShell>;
}
