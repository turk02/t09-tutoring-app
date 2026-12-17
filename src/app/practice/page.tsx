import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { listSessions } from "@/lib/store";
import { PageShell } from "@/components/ui";

export default function ResumePracticePage() {
  return <Suspense fallback={<PageShell><p>Opening practice…</p></PageShell>}><Resume /></Suspense>;
}
async function Resume() {
  await connection();
  const round = (await listSessions()).find(s => s.status !== "completed");
  return redirect(round ? `/sessions/${round.id}/practice` : "/sessions/new");
}
