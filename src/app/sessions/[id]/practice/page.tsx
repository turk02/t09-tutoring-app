import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { getSession } from "@/lib/store";
import { mission } from "@mission";
import { PracticeExperience } from "@/features/PracticeExperience";
import { StartingPractice } from "./StartingPractice";
import { submitAnswers } from "./actions";
export const metadata: Metadata = { title: "Practice" };
export default function PracticePage({ params, searchParams }: PageProps<"/sessions/[id]/practice">) {
  return <Suspense fallback={<PageShell><p>Loading practice…</p></PageShell>}>
    {Promise.all([params, searchParams]).then(([{ id }, search]) => <Practice id={id} noHints={search.hints === "off"} />)}
  </Suspense>;
}
async function Practice({ id, noHints }: { id: string; noHints: boolean }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.status === "completed") redirect(`/sessions/${id}/results`);
  if (session.material.status !== "ready") redirect(`/sessions/${id}/material`);
  return <PageShell>
    {session.practice.status !== "ready" ? <StartingPractice sessionId={id} status={session.practice.status} error={session.practice.error} count={mission.practice.count} /> :
      <PracticeExperience sessionId={id} initialQuestions={session.practice.questions} noHints={noHints} action={submitAnswers.bind(null, id)}
        submit={<Button type="submit" size="lg" className="w-full" data-step="submit-answers">Submit answers · How did I do? →</Button>} />}
  </PageShell>;
}
