import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/ui";
import { getProfile } from "@/lib/store";
export default function Home() {
  return <Suspense fallback={<PageShell><p>Loading…</p></PageShell>}><Start /></Suspense>;
}
async function Start() {
  return redirect((await getProfile()) ? "/sessions/new" : "/onboard");
}
