import Link from "next/link";
import Image from "next/image";
import { Suspense, type ReactNode } from "react";
import { Navigation } from "@/features/Navigation";

export function PageShell({ title, intro, actions, children }: { title?: ReactNode; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="app-bar"><div className="app-frame">
      <div className="flex items-center justify-between gap-3">
        <Link href="/onboard" className="app-name flex items-center gap-2">
          <span className="brand-artwork" aria-hidden="true"><Image src="/icon.svg" width={1080} height={1080} alt="" unoptimized loading="eager" /></span>
          <span>Teen Speak<small>A Parent’s Guide</small></span>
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
