import type { ReactNode } from "react";
import { EverydayIllustration } from "./EverydayIllustration";

export function KnowledgeIntro({ children }: { children: ReactNode }) {
  return <header className="knowledge-hero">
    <div><p className="eyebrow">Knowledge · A place to begin</p><h1>A little understanding<br /> goes a long way.</h1><p className="editorial-intro">Scroll down to learn the six domains and explore practical ways to listen, stay connected, and set clear expectations with your teen. If you’d rather try a conversation now, select ‘Skip to practice.’</p>{children}</div>
    <EverydayIllustration scene="table" />
  </header>;
}
