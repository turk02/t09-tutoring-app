"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navigation({ footer = false }: { footer?: boolean }) {
  const path = usePathname();
  const sessionId = path.match(/\/sessions\/([^/]+)\//)?.[1];
  const step = path.includes("/results") ? 3 : path.includes("/practice") ? 2 : path.includes("/sessions/") ? 1 : 0;
  const links = ["/onboard", sessionId ? `/sessions/${sessionId}/material` : "/sessions/new", sessionId ? `/sessions/${sessionId}/practice` : "/practice", sessionId ? `/sessions/${sessionId}/results` : "/results"];
  const labels = ["Know me", "Knowledge", "Practice", "Results"];
  const paths = ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 22v-2a8 8 0 0 1 16 0v2", "M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3Z M12 6v16", "m9 4 12 8-12 8V4Z M3 5v14", "M4 21V11h4v10 M10 21V3h4v18 M16 21v-7h4v7"];
  return <nav className={footer ? "footer-tabs" : "step-nav"} aria-label={footer ? "Main navigation" : "Your progress"}>
    {labels.map((label, i) => {
      const current = step === i ? "step" as const : undefined;
      const content = <>{footer && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[i]} /></svg>}{label}</>;
      const className = footer ? "footer-tab" : `step-pill ${i < step ? "is-done" : ""}`;
      return i <= step || i >= 2 ? <Link key={label} href={links[i]} className={className} aria-current={current}>{content}</Link> : <span key={label} className={className} aria-current={current} aria-disabled={true}>{content}</span>;
    })}
  </nav>;
}
