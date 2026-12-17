/** The setup owns round length; saved active rounds keep their existing length. */
export function conversationCount(value: unknown): number {
  const count = Number(value ?? 3);
  if (!Number.isInteger(count) || count < 1 || count > 5) throw new Error("Choose 1 to 5 conversations.");
  return count;
}

/** Strip the old teaching suffix from unfinished rounds created before this update. */
export function situationOnly(prompt: string): string {
  return prompt.split(/\n\nPractice focus:/i)[0];
}
