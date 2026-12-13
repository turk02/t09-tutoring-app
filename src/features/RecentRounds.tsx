import "server-only";
import Link from "next/link";
import { getSession, listSessions, type Session } from "@/lib/store";
import { completedRoundTime, recentCompletedRounds } from "./round-history";
import { EverydayIllustration } from "./EverydayIllustration";

/** A quiet index, not a feed: only the selected round renders its reflection. */
export async function RecentRounds({ selectedId }: { selectedId: string }) {
  const saved = (await listSessions()).filter(round => round.status === "completed");
  const rounds: Session[] = [];
  for (let offset = 0; offset < saved.length; offset += 20) {
    const batch = await Promise.all(saved.slice(offset, offset + 20).map(round => getSession(round.id)));
    rounds.push(...batch.filter((round): round is Session => round !== null));
  }
  const recent = recentCompletedRounds(rounds, selectedId);
  const numbers = new Map(recentCompletedRounds(rounds, "", rounds.length).map((round, index) => [round.id, rounds.length - index]));
  return <aside className="journal-sidebar" aria-label="Your saved practice">
    <h2>Recent rounds</h2><p>Return to a moment. Notice what’s changed.</p>
    <nav className="round-list mt-4" aria-label="Saved practice rounds">
      {recent.map(round => <Link key={round.id} href={`/sessions/${round.id}/results`} className="round-link" aria-current={round.id === selectedId ? "page" : undefined}>
        Round {numbers.get(round.id)} · {new Date(completedRoundTime(round)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
        <span>{round.practice.questions.length} {round.practice.questions.length === 1 ? "conversation" : "conversations"} · {new Date(completedRoundTime(round)).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC{round.id === selectedId ? " · reading now" : ""}</span>
      </Link>)}
    </nav><EverydayIllustration scene="phone" />
  </aside>;
}
