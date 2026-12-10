import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Notice, PageShell } from "@/components/ui";
import { getProfile, getSession } from "@/lib/store";
import { mission } from "@mission";
import { PracticeExperience } from "@/features/PracticeExperience";
import { openQuestion } from "@/features/open-practice";
import { StartingPractice } from "./StartingPractice";
import { submitAnswers } from "./actions";
import { usesExternalAI } from "@/features/coach-config";
export const metadata: Metadata = { title: "Practice" };
export default function PracticePage({ params, searchParams }: PageProps<"/sessions/[id]/practice">) {
  return <Suspense fallback={<PageShell><p>Loading practice…</p></PageShell>}>
    {Promise.all([params, searchParams]).then(([{ id }, search]) => <Practice id={id} noHints={search.hints === "off"} changed={search.changed === "1"} />)}
  </Suspense>;
}
async function Practice({ id, noHints, changed }: { id: string; noHints: boolean; changed: boolean }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.status === "completed") redirect(`/sessions/${id}/results`);
  if (session.material.status !== "ready") redirect(`/sessions/${id}/material`);
  const profile = await getProfile();
  return <PageShell>
    {changed && <Notice tone="warning">This practice set changed in another tab. No responses were submitted or scored. Please use the current set below.</Notice>}
    {session.practice.status !== "ready" ? <StartingPractice sessionId={id} status={session.practice.status} error={session.practice.error} count={mission.practice.count} /> :
      <PracticeExperience key={session.practice.questions.map(q => q.id).join(",")} externalAI={usesExternalAI()} parentName={profile?.learnerName ?? ""} sessionId={id} initialQuestions={session.practice.questions.map(openQuestion)} initialAnswers={session.answers} noHints={noHints || session.answers.__no_hints === "yes"} action={submitAnswers.bind(null, id)}
        submit={<Button type="submit" size="lg" className="w-full" data-step="submit-answers">View My Reflection →</Button>} />}
  </PageShell>;
}
