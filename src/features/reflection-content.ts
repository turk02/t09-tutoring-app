/** Pure boundaries shared by the server integration and regression tests. */
export function withoutParentName(text: string, name: string) {
  let clean = text;
  const parts = [...new Set([name.trim(), ...name.trim().split(/\s+/)].filter(Boolean))].sort((a, b) => b.length - a.length);
  for (const part of parts) {
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    clean = clean.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, "giu"), "$1[parent]");
  }
  return clean;
}

export function composeReflection(name: string, excerpt: string, observation: string, question: string, responses: string[]): string {
  if (!excerpt.trim() || excerpt.length > 120 || /[.!?\n]/.test(excerpt) || !responses.some(r => r.includes(excerpt))) throw new Error("Reflection must quote the parent's own response.");
  const note = observation.trim().replace(/[.!?]+$/, "").replace(/^You\b/, "you");
  if (!note || note.length > 200 || /[.!?\n]/.test(note) || /\b(score|grade|correct|incorrect|wrong|perfect|excellent)\b/i.test(note)) throw new Error("Reflection must be supportive, not evaluative.");
  // Concrete needs may be described as confidence growing or financial limits
  // shifting; requiring the literal word "needs" rejects valid natural questions.
  if (question.length > 260 || !question.endsWith("?") || question.split("?").length !== 2 || /[.!\n]/.test(question) || !/(evolv|chang|grow|shift|adapt|adjust)/i.test(question) || !/teen/i.test(question) || !/(your own|your needs|both)/i.test(question)) throw new Error("Reflection needs one gentle question about evolving needs.");
  const first = `${name.trim() ? `${name.trim()}, you` : "You"} made time to invest in your relationship, even though these conversations can be hard.`;
  return `${first} There is no single right response; in your words “${excerpt},” ${note}. ${question}`;
}

/** A draft starts with the selected reflection alone, never the source transcript. */
export function reflectionMailto(recipient: string, subject: string, reflection: string) {
  const email = recipient.trim();
  if (email && !/^[^\s@?&#,;:]+@[^\s@?&#,;:]+\.[^\s@?&#,;:]+$/.test(email)) throw new Error("Enter one email address, or leave it blank.");
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reflection)}`;
}
