"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { conversationalVoice, conversationSegments } from "./conversation-speech";

interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function useConversationSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const token = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const cancel = useCallback(() => {
    token.current++; clearTimeout(timer.current);
    if (recognition.current) { recognition.current.onresult = null; recognition.current.abort(); recognition.current = null; }
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    window.speechSynthesis?.getVoices();
    return cancel;
  }, [cancel]);

  function stop() {
    cancel();
    setSpeaking(false); setListening(false); setNotice("");
  }

  function speak(scenario: string, prompt: string) {
    stop(); setNotice("");
    if (!("speechSynthesis" in window)) { setNotice("Read-aloud isn’t available here. Read and Type keeps the same conversation."); return; }
    const current = token.current;
    const chunks = conversationSegments(scenario, prompt);
    const voice = conversationalVoice(window.speechSynthesis.getVoices());
    setSpeaking(true);
    function next(index: number) {
      if (current !== token.current) return;
      if (index === chunks.length) { setSpeaking(false); return; }
      const words = new SpeechSynthesisUtterance(chunks[index]);
      words.lang = voice?.lang ?? "en-US";
      if (voice) words.voice = voice;
      words.rate = 0.94; words.pitch = 1; words.volume = 1;
      words.onend = () => { if (current === token.current) timer.current = setTimeout(() => next(index + 1), 450); };
      words.onerror = () => { if (current === token.current) { setSpeaking(false); setNotice("Audio couldn’t play. Try reading again, or switch to Read and Type without losing your place."); } };
      window.speechSynthesis.speak(words);
    }
    next(0);
  }

  function listen(existing: string, onWords: (text: string) => void) {
    if (listening) { recognition.current?.stop(); return; }
    stop(); setNotice("");
    const Speech = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!Speech) { setNotice("Voice input isn’t supported here. Switch to Read and Type; your scenario and words will stay."); return; }
    const rec = new Speech();
    rec.lang = "en-US"; rec.interimResults = true; rec.continuous = true;
    rec.onresult = event => {
      if (recognition.current !== rec) return;
      const words = Array.from(event.results).map(result => result[0].transcript).join(" ");
      onWords([existing.trim(), words.trim()].filter(Boolean).join(" ").slice(0, 4000));
    };
    rec.onerror = event => {
      if (recognition.current !== rec) return;
      setListening(false);
      setNotice(event.error === "not-allowed" ? "Microphone access was denied. You can switch to Read and Type without losing your place." : "Voice input stopped. Try again or switch to Read and Type; your words stay here.");
    };
    rec.onend = () => { if (recognition.current === rec) setListening(false); };
    recognition.current = rec;
    try { rec.start(); setListening(true); setNotice("Listening… respond in your own words."); }
    catch { setListening(false); setNotice("Voice input couldn’t start. Switch to Read and Type to continue this conversation."); }
  }
  return { speaking, listening, notice, speak, listen, stop };
}
