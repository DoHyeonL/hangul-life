// 효과음은 Web Audio로 직접 만들어요 (소리 파일이 없어요).

let ctx: AudioContext | null = null;

// 소리 켜기/끄기 (브라우저에 기억해요)
const MUTE_KEY = "hangul-life-muted";
let muted = false;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") muted = localStorage.getItem(MUTE_KEY) === "1";

export const soundSetting = {
  get: () => muted,
  getServer: () => false,
  set(v: boolean) {
    muted = v;
    localStorage.setItem(MUTE_KEY, v ? "1" : "0");
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slideTo?: number) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

// 점을 지날 때마다 "작은 별"(작자 미상 민요, 저작권 없음)을 한 음씩 이어서 연주해요
const MELODY = [523.25, 523.25, 783.99, 783.99, 880, 880, 783.99, 698.46, 698.46, 659.25, 659.25, 587.33, 587.33, 523.25];
let melodyStep = 0;

export const sfx = {
  unlock: () => void ac(),
  note: () => {
    tone(MELODY[melodyStep % MELODY.length], 0.2, "sine", 0.13);
    melodyStep += 1;
  },
  resetMelody: () => {
    melodyStep = 0;
  },
  stroke: () => tone(660, 0.12, "sine", 0.12, 0, 880),
  wrong: () => {
    tone(220, 0.18, "triangle", 0.12);
    tone(180, 0.2, "triangle", 0.1, 0.08);
  },
  done: () => [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.22, "sine", 0.12, i * 0.08)),
  laser: () => tone(1200, 0.08, "square", 0.025, 0, 500),
  hit: () => {
    tone(880, 0.1, "sine", 0.14);
    tone(1320, 0.16, "sine", 0.12, 0.06);
  },
  bad: () => tone(160, 0.22, "sawtooth", 0.06, 0, 90),
};

