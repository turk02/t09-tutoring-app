"use client";
// LOCKED (core). Loads the game on the client only: Phaser never runs on the server.
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { GameQuestion } from "./contract";

const GameStage = dynamic(() => import("./GameStage"), {
  ssr: false,
  loading: () => <p className="text-ink-muted">Loading the game…</p>,
});

export function GameMount(props: { sessionId: string; questions: GameQuestion[]; learnerName: string; problem: string | null; children: ReactNode }) {
  return <GameStage {...props} />;
}
