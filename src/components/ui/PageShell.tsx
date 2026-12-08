import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { APP_NAME } from "@/theme/brand";
import { Navigation } from "@/features/Navigation";

export function PageShell({ title, intro, actions, children }: { title?: ReactNode; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <>
    <header className="app-bar"><div className="app-frame">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="app-name flex items-center gap-2">
          <svg width="30" height="34" viewBox="0 0 28 32" fill="none" className="shrink-0" aria-hidden="true"><path d="M14 8C6-1 0 10 7 17l7 7 7-7c7-7 1-18-7-9Z" fill="#E8635A"/><path d="M9 4C6 1 2 4 4 8M16 5c1-5 8-4 7 1M5 11c0 5 5 8 9 12" stroke="#2d6a4f" strokeWidth="1.4" strokeLinecap="round"/></svg>
          <span>{APP_NAME}</span>
        </Link>{actions}
      </div>
      <Suspense><Navigation /></Suspense>
    </div></header>
    <main className="app-frame app-main">
      {(title || intro) && <div className="mb-5">{title && <h1 className="font-display text-2xl font-extrabold">{title}</h1>}{intro && <p className="mt-2 text-sm text-ink-muted">{intro}</p>}</div>}
      {children}
    </main>
    <footer className="app-footer"><div className="app-frame"><Suspense><Navigation footer /></Suspense></div></footer>
  </>;
}
