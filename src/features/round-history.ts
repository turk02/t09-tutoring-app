import type { Session } from "@/lib/store";
export function completedRoundTime(session: Session) { return session.answers.__completed_at ?? session.started_at; }
export function recentCompletedRounds(sessions: Session[], selectedId: string, limit = 20) {
  const completed = sessions.filter(s => s.status === "completed").sort((a, b) => completedRoundTime(b).localeCompare(completedRoundTime(a)));
  const recent = completed.slice(0, limit);
  const selected = completed.find(s => s.id === selectedId);
  if (selected && !recent.some(s => s.id === selectedId)) recent.push(selected);
  return recent;
}
