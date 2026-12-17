// LOCKED (core). Sounds made with the Web Audio API: no files, no network.
// Muted state is remembered in localStorage.
type Wave = OscillatorType;

let ctx: AudioContext | null = null;
let muted = typeof window !== "undefined" && window.localStorage?.getItem("game-muted") === "1";
const listeners = new Set<() => void>();

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Play one tone. freq in Hz, ms long; slide to `to` Hz if given. */
export function tone(freq: number, ms = 120, type: Wave = "sine", volume = 0.15, to?: number, delayMs = 0) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delayMs / 1000;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + ms / 1000);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + ms / 1000 + 0.02);
}

/** Short noise burst (hits, thuds). */
export function noise(ms = 90, volume = 0.12) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const len = Math.floor((a.sampleRate * ms) / 1000);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  const gain = a.createGain();
  gain.gain.value = volume;
  src.buffer = buf;
  src.connect(gain).connect(a.destination);
  src.start();
}

export const sound = {
  tone,
  noise,
  /** A whoosh for the game's own action (kick, shot, jump...). */
  action: () => tone(320, 140, "triangle", 0.12, 640),
  right: () => {
    tone(660, 110, "square", 0.08);
    tone(990, 160, "square", 0.08, undefined, 100);
  },
  wrong: () => tone(220, 260, "sawtooth", 0.08, 110),
  pop: () => tone(880, 60, "sine", 0.1),
  lifeLost: () => tone(300, 300, "triangle", 0.12, 90),
  gameOver: () => [392, 330, 262].forEach((f, i) => tone(f, 260, "triangle", 0.12, undefined, i * 220)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 180, "square", 0.07, undefined, i * 120)),
  /** Call from a click or key press so browsers allow sound. */
  unlock: () => void audio(),
  isMuted: () => muted,
  setMuted(value: boolean) {
    muted = value;
    window.localStorage?.setItem("game-muted", value ? "1" : "0");
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
