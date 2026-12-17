/** Prefer enhanced conversational voices, falling back to the device's English voice. */
export function conversationalVoice(voices: SpeechSynthesisVoice[]) {
  return voices.filter(v => /^en(?:-|_)/i.test(v.lang)).sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) =>
      (/natural|neural|premium|enhanced/i.test(v.name) ? 20 : 0) +
      (/samantha|jenny|aria|google.*english/i.test(v.name) ? 10 : 0) +
      (v.lang.toLowerCase() === "en-us" ? 2 : 0) + (v.default ? 1 : 0);
    return score(b) - score(a);
  })[0];
}

/** Short utterances and a pause between sentences avoid rushed, list-like speech. */
export function conversationSegments(scenario: string, prompt: string) {
  const sentences = scenario.split(/(?<=[.!?])\s+/u).flatMap(sentence => sentence.match(/.{1,180}(?:\s|$)|\S+/gu) ?? []).map(sentence => sentence.trim()).filter(Boolean);
  return ["Here’s the situation.", ...sentences, "Take a moment.", prompt, "Use your own words. I’m listening when you’re ready."];
}
