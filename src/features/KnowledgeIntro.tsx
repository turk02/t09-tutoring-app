import type { ReactNode } from "react";
import { EverydayIllustration } from "./EverydayIllustration";

export function KnowledgeIntro({ name = "", children }: { name?: string; children: ReactNode }) {
  return <header className="knowledge-hero">
    <div><p className="eyebrow">Knowledge · A place to begin</p><h1>A little understanding<br /> goes a long way.</h1><p className="editorial-intro">{name ? `${name}, explore` : "Explore"} new ways to listen, connect, and guide your teen toward independence.</p>{children}</div>
    <EverydayIllustration scene="table" />
  </header>;
}
