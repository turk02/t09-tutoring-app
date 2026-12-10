"use server";

import { redirect } from "next/navigation";
import { saveProfile } from "@/lib/store";
import { mission } from "@mission";

/** Saves who the app is for (data/profile.json), then home. */
export async function saveOnboarding(form: FormData): Promise<void> {
  const clean = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
  const learnerName = clean("name", 40);
  await saveProfile({
    learnerName,
    persona: clean("persona", 200),
    goal: clean("goal", 200),
    topic: clean("topic", 120),
    level: clean("level", 20) || mission.level,
    createdAt: new Date().toISOString(),
  });
  redirect("/sessions/new");
}
