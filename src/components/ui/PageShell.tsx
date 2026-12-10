import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { APP_NAME } from "@/theme/brand";
import { Navigation } from "@/features/Navigation";

export function PageShell({ title, intro, actions, children }: { title?: ReactNode; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <>
    <header className="app-bar"><div className="app-frame">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="app-name flex items-center gap-2">
          <svg width="30" height="34" viewBox="0 0 28 32" fill="none" className="shrink-0" aria-hidden="true"><path d="M5 5h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H12l-7 5v-5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#edf5ef" stroke="#2d6a4f" strokeWidth="1.5"/><path d="M8 12h12M8 17h8" stroke="#2d6a4f" strokeWidth="1.5" strokeLinecap="round"/></svg>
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
