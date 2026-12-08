import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, PageShell } from "@/components/ui";
import { getSession, pageUrl } from "@/lib/store";
import { FrameworkGuide } from "@/features/FrameworkGuide";
import { ReadingMaterial } from "./ReadingMaterial";
export const metadata: Metadata = { title: "What I’m studying" };
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return <Suspense fallback={<PageShell title="Your learning material"><p>Loading…</p></PageShell>}>{params.then(({ id }) => <Material id={id} />)}</Suspense>;
}
async function Material({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  const { material } = session;
  return <PageShell><div className="grid gap-5">
    <Card title="Your learning material">
      <FrameworkGuide expand />
      {material.status !== "ready" ? <div className="mt-4"><ReadingMaterial sessionId={id} status={material.status} error={material.error} /></div> : <div className="mt-5">
        <p className="mb-4 text-sm text-ink-muted">{material.summary}</p>
        <details className="mb-4 rounded-control border border-line p-3 text-sm">
          <summary className="cursor-pointer font-semibold text-accent">Key ideas from your material</summary>
          <ul className="mt-3 grid gap-3">{material.key_ideas.map(idea => <li key={idea.id}><h3 className="font-semibold">{idea.title}</h3><p className="mt-1 text-xs leading-relaxed text-ink-muted">{idea.explanation}</p></li>)}</ul>
        </details>
        <ButtonLink href={`/sessions/${id}/practice`} size="lg" data-step="start-practice" className="w-full">Start Practice →</ButtonLink>
      </div>}
    </Card>
    <details className="rounded-card border border-line bg-surface p-4 text-sm"><summary className="font-semibold text-accent">Your session material</summary><p className="mt-3 whitespace-pre-wrap break-words text-xs text-ink-muted">{material.text}</p>
      {Array.from({ length: material.page_count }, (_, i) => <div key={i} className="mt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pageUrl(id, i + 1)} alt={`Uploaded page ${i + 1}`} className="w-full rounded-control" />
      </div>)}
    </details>
  </div></PageShell>;
}
