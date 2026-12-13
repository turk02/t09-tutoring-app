import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { APP_NAME } from "@/theme/brand";
import { Navigation } from "@/features/Navigation";

export function PageShell({ title, intro, actions, children }: { title?: ReactNode; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="app-bar"><div className="app-frame">
      <div className="flex items-center justify-between gap-3">
        <Link href="/onboard" className="app-name flex items-center gap-2" aria-label={APP_NAME}>
          <svg width="34" height="38" viewBox="0 0 36 38" fill="none" className="shrink-0" aria-hidden="true"><path d="M4 3h24v21H13l-9 7V3Z" fill="#9b4935"/><path d="M12 11h20v24l-8-6H12V11Z" fill="#f2daca" stroke="#faf6ee" strokeWidth="2"/><path d="M17 17h10M17 22h7" stroke="#9b4935" strokeWidth="1.5" strokeLinecap="round"/></svg>
          <span>Speaking Teen<small>A Parent’s Guide</small></span>
        </Link>{actions}
      </div>
      <Suspense><Navigation /></Suspense>
    </div></header>
    <main id="main-content" className="app-frame app-main">
      {(title || intro) && <div className="mb-5">{title && <h1 className="font-display text-2xl font-extrabold">{title}</h1>}{intro && <p className="mt-2 text-sm text-ink-muted">{intro}</p>}</div>}
      {children}
    </main>
    <footer className="app-footer"><div className="app-frame"><Suspense><Navigation footer /></Suspense></div></footer>
  </>;
}
