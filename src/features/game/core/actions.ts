"use server";
// LOCKED (core). Grades one try on the server, so answers never reach the
// browser before the learner has tried. Saving still happens through the
// practice form (hidden q_<id> fields) exactly as in quiz mode.
import { gradeByApp } from "@/lib/checks";
import { getSession, isUuid } from "@/lib/store";

export async function checkGameAnswer(
  sessionId: string,
  questionId: string,
  choice: string,
): Promise<{ correct: boolean; rightChoice: string; explanation: string | null } | null> {
  if (!isUuid(sessionId)) return null;
  const session = await getSession(sessionId);
  const q = session?.practice.questions.find((x) => x.id === questionId);
  if (!q || q.type !== "multiple_choice") return null;
  const graded = gradeByApp(q, choice);
  return { correct: graded?.result === "right", rightChoice: q.answer.trim().toUpperCase(), explanation: q.explanation || null };
}
