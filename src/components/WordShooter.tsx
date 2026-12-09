"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  AlarmClock,
  Check,
  ChevronLeft,
  Pause,
  X,
} from "lucide-react";
import { getCategory, type Word } from "@/data/words";
import { sfx } from "@/lib/audio";
import { pen } from "@/lib/pen";
import { MainButton, SubButton } from "./ui";
import { ClueText } from "./ClueText";
import { ShootResult } from "./ShootResult";

const GAME_SECONDS = 300;
const FIELD_MAX = 900;
// 새 문제의 정답은 이 시간(초) 안에 꼭 떨어지기 시작해요 (화면에 보이기까지 2초 안)
const DUE_SEC = 1.6;

// 점수: 맞히면 +20, 다른 낱말을 쏘거나 정답을 놓치면 -10 (0점 아래로는 안 내려가요)
const HIT_POINTS = 20;
// 숨은 난이도 (화면에 단계를 보여주지 않아요)
// 300점(정답 15개쯤)부터 정답 낱말을 두 번 맞혀야 깨지고,
// 500점(정답 25개쯤)부터 낱말이 더 빨리 떨어져요
const TOUGH_FROM = 300;
const FAST_FROM = 500;
const FAST_SPEED = 1.4;
const WRONG_POINTS = 10;

type Item = {
  word: Word;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  sway: number;
  phase: number;
  state: "fall" | "hit" | "bad" | "fade";
  t: number;
  hp: number; // 깨지기까지 맞혀야 하는 횟수
  crackT: number; // 금이 간 뒤 지난 시간 (흔들림 연출)
};
type Bullet = { x: number; y: number };
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
};
type Dot = { x: number; y: number; z: number };
type Meteor = { x: number; y: number; t: number };

type Phase = "play" | "paused" | "end";
type Feedback = {
  kind: "hit" | "bad" | "miss";
  word: Word;
  key: number;
} | null;
type Stats = {
  score: number;
  hits: number;
  wrong: number;
  missed: number;
  review: Word[];
  full: boolean;
};

function loadImg(src: string) {
  const img = new Image();
  img.src = src;
  return img;
}

export function WordShooter({
  id,
  onExit,
}: {
  id: string;
  onExit: () => void;
}) {
  const cat = getCategory(id)!;
  const areaRef = useRef<HTMLDivElement>(null);
  const clueRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("play");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [score, setScore] = useState(0);
  const [pop, setPop] = useState<{
    key: number;
    text: string;
    good: boolean;
  } | null>(null);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [target, setTarget] = useState<Word>(cat.words[0]);
  const [stats, setStats] = useState<Stats | null>(null);
  const phaseRef = useRef<Phase>("play");

  // 알림은 잠깐만 보여줘요
  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(() => setFeedback(null), 1800);
    return () => clearTimeout(id);
  }, [feedback]);

  const g = useRef({
    W: 0,
    H: 0,
    dpr: 1,
    fx0: 0,
    fw: 0,
    shipX: 0,
    shipY: 0,
    font: `24px sans-serif`,
    items: [] as Item[],
    bullets: [] as Bullet[],
    sparks: [] as Spark[],
    dots: [] as Dot[],
    target: cat.words[0],
    elapsed: 0,
    spawnIn: 0,
    sinceTarget: 0,
    targetShown: false, // 이번 문제의 정답이 화면에 나왔는지
    // 새 문제가 나오면 정답 1개 + 다른 낱말 1~2개를 한 묶음으로, 서로 다른 줄에 1초 간격으로 내요
    asked: new Set<string>(), // 이번 판에 이미 낸 문제
    needWave: true,
    wave: [] as Word[],
    meteor: null as Meteor | null,
    meteorIn: 3,
    glow: 0, // 정답을 맞히면 하늘이 잠깐 환해져요
    fireCd: 0,
    firing: false,
    keys: { left: false, right: false },
    pointerX: null as number | null,
    touchId: null as number | null,
    touchLastX: 0,
    hits: 0,
    score: 0,
    boxBottom: 140,
    wrong: 0,
    missed: 0,
    review: [] as Word[],
    shakeT: 0,
    lastSec: GAME_SECONDS,
    imgs: null as null | Record<"ship" | "laser" | "flame", HTMLImageElement>,
  });

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    const s = g.current;
    s.imgs = {
      ship: loadImg("/img/game/ship.webp"),
      laser: loadImg("/img/game/laser.webp"),
      flame: loadImg("/img/game/flame.webp"),
    };
    const family = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-jua-face")
      .trim();
    s.font = `25px ${family || "sans-serif"}, "Noto Sans KR", sans-serif`;
    void document.fonts?.load(s.font, "가나다");
  }, []);

  const addReview = (w: Word) => {
    const s = g.current;
    if (!s.review.some((x) => x.ko === w.ko)) s.review.push(w);
  };

  const finish = useCallback(
    (full: boolean) => {
      const s = g.current;
      setStats({
        score: s.score,
        hits: s.hits,
        wrong: s.wrong,
        missed: s.missed,
        review: [...s.review],
        full,
      });
      setPhaseBoth("end");
      if (s.hits > 0) {
        sfx.done();
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
    },
    [setPhaseBoth],
  );

  const start = useCallback(() => {
    sfx.unlock();
    const s = g.current;
    s.items = [];
    s.bullets = [];
    s.sparks = [];
    s.elapsed = 0;
    s.spawnIn = 0.4;
    s.fireCd = 0;
    s.hits = 0;
    s.score = 0;
    s.wrong = 0;
    s.missed = 0;
    s.review = [];
    s.lastSec = GAME_SECONDS;
    s.shipX = s.fx0 + s.fw / 2;
    s.target = cat.words[Math.floor(Math.random() * cat.words.length)];
    s.asked = new Set([s.target.ko]);
    s.sinceTarget = 0;
    s.needWave = true;
    s.wave = [];
    setTarget(s.target);
    setTimeLeft(GAME_SECONDS);
    setStats(null);
    setScore(0);
    setPop(null);
    setFeedback(null);
    setPhaseBoth("play");
  }, [cat.words, setPhaseBoth]);

  // 게임 영역 크기 (처음 크기를 잰 뒤 바로 시작해요)
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  }, [start]);
  useEffect(() => {
    const s0 = () => startRef.current();
    const area = areaRef.current!;
    const canvas = canvasRef.current!;
    const resize = () => {
      // 설명 상자 아래 끝 (게임 상자 안 좌표)
      const clue = clueRef.current;
      if (clue)
        g.current.boxBottom =
          clue.getBoundingClientRect().bottom -
          area.getBoundingClientRect().top;
      const s = g.current;
      const W = area.clientWidth;
      const H = area.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const oldFx0 = s.fx0;
      const oldFw = s.fw || 1;
      s.W = W;
      s.H = H;
      s.dpr = dpr;
      s.fw = Math.min(W, FIELD_MAX);
      s.fx0 = (W - s.fw) / 2;
      s.shipY = H - 54;
      s.shipX = s.shipX
        ? s.fx0 + ((s.shipX - oldFx0) / oldFw) * s.fw
        : s.fx0 + s.fw / 2;
      if (!s.dots.length) {
        for (let i = 0; i < 90; i++)
          s.dots.push({
            x: Math.random(),
            y: Math.random(),
            z: 0.3 + Math.random() * 0.7,
          });
      }
    };
    resize();
    s0();
    const ro = new ResizeObserver(resize);
    ro.observe(area);
    if (clueRef.current) ro.observe(clueRef.current); // 설명이 두 줄이 되면 상자 높이가 바뀌어요
    return () => ro.disconnect();
  }, []);

  // 키보드
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = g.current;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        s.keys.left = true;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        s.keys.right = true;
      else if (e.key === " ") {
        if ((e.target as HTMLElement)?.tagName === "SELECT") return;
        e.preventDefault();
        if (phaseRef.current === "play") s.firing = true;
      } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (phaseRef.current === "play") setPhaseBoth("paused");
        else if (phaseRef.current === "paused") setPhaseBoth("play");
      } else return;
      if (
        phaseRef.current === "play" &&
        (e.key.startsWith("Arrow") || e.key === " ")
      )
        e.preventDefault();
      if (s.keys.left || s.keys.right) s.pointerX = null;
    };
    const up = (e: KeyboardEvent) => {
      const s = g.current;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        s.keys.left = false;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        s.keys.right = false;
      else if (e.key === " ") s.firing = false;
    };
    const hide = () => {
      if (document.hidden && phaseRef.current === "play")
        setPhaseBoth("paused");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [setPhaseBoth]);

  // 게임 루프
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();

    const pickTarget = () => {
      const s = g.current;
      // 이전 목표 낱말이 아직 떨어지고 있으면 헷갈리지 않게 사라지게 해요
      for (const it of s.items) {
        if (it.state === "fall" && it.word.ko === s.target.ko) {
          it.state = "fade";
          it.t = 0;
        }
      }
      // 카테고리 낱말을 한 바퀴 다 내기 전에는 같은 문제가 다시 안 나와요
      let pool = cat.words.filter(
        (w) => w.ko !== s.target.ko && !s.asked.has(w.ko),
      );
      if (!pool.length) {
        s.asked.clear();
        s.asked.add(s.target.ko);
        pool = cat.words.filter((w) => w.ko !== s.target.ko);
      }
      const next = pool[Math.floor(Math.random() * pool.length)];
      s.asked.add(next.ko);
      // 새 설명에 나오는 다른 낱말이 떨어지고 있으면 헷갈리니까 사라지게 해요
      for (const it of s.items) {
        if (
          it.state === "fall" &&
          it.word.ko !== next.ko &&
          next.desc.includes(it.word.ko)
        ) {
          it.state = "fade";
          it.t = 0;
        }
      }
      s.target = next;
      s.sinceTarget = 0;
      // 새 정답이 이미 떨어지고 있으면 그걸로 충분해요
      s.targetShown = s.items.some((it) => it.state === "fall" && it.word.ko === next.ko);
      s.needWave = true;
      s.wave = [];
      s.spawnIn = Math.min(s.spawnIn, 0.35);
      setTarget(next);
    };

    const spawn = () => {
      const s = g.current;
      const progress = s.elapsed / GAME_SECONDS;
      // 목표 낱말은 화면에 한 번에 하나만 떨어지게 해요
      const targetFalling = s.items.some(
        (it) => it.state === "fall" && it.word.ko === s.target.ko,
      );
      // 설명 안에 나오는 낱말은 헷갈리니까 떨어뜨리지 않아요
      const others = cat.words.filter(
        (w) => w.ko !== s.target.ko && !s.target.desc.includes(w.ko),
      );
      if (s.needWave) {
        // 정답이 묶음 안 몇 번째에 나올지는 매번 달라요
        const mix = <T,>(a: T[]) =>
          a
            .map((v) => [Math.random(), v] as const)
            .sort((x, y) => x[0] - y[0])
            .map(([, v]) => v);
        const n = Math.random() < 0.5 ? 2 : 3;
        const rest = mix(others).slice(0, n - 1);
        // 정답은 묶음의 첫째나 둘째로만 나와요 (다른 낱말이 먼저 나와 헷갈리게 하되, 늦지 않게)
        const at = Math.random() < 0.5 ? 0 : 1;
        s.wave = [...rest.slice(0, at), s.target, ...rest.slice(at)];
        s.needWave = false;
      }
      // 새 문제가 나오고 1.6초가 지나도록 정답이 안 나왔으면 바로 정답을 내요 (2초 안에 꼭 보이게)
      const due = !s.targetShown && s.sinceTarget >= DUE_SEC;
      if (due) s.wave = s.wave.filter((w) => w.ko !== s.target.ko);
      const word: Word = due
        ? s.target
        : s.wave.length
        ? s.wave[0]
        : !targetFalling && s.sinceTarget > 6
          ? s.target // 혹시 정답이 화면에 없으면 다시 내요
          : others[Math.floor(Math.random() * others.length)];
      const isTarget = word.ko === s.target.ko;
      ctx.font = s.font;
      const w = ctx.measureText(word.ko).width + 40;
      const h = 52;
      // 막 떨어지기 시작한 낱말과 겹치지 않는 자리를 찾고, 없으면 조금 뒤에 다시 시도해요
      let x = -1;
      for (let tries = 0; tries < 16; tries++) {
        const cx =
          s.fx0 + 14 + w / 2 + Math.random() * Math.max(1, s.fw - 28 - w);
        // 같은 세로줄 규칙: 정답은 다른 낱말 위에 절대 겹치지 않게(가려서 못 쏘는 일을 막아요),
        // 다른 낱말은 아래쪽 절반까지 내려간 낱말 위라면 같은 줄에 나와도 돼요
        const half = s.boxBottom + (s.shipY - s.boxBottom) * 0.5;
        const clash = s.items.some(
          (it) =>
            (it.state === "fall" || it.state === "fade") &&
            Math.abs(it.x - cx) < (it.w + w) / 2 + 12 &&
            (isTarget || it.y < half),
        );
        if (!clash) {
          x = cx;
          break;
        }
      }
      if (x < 0 && due) {
        // 늦은 정답은 자리를 만들어서라도 내요: 정답 자리 아래로 떨어지는 다른 낱말을 사라지게 해요
        x = s.fx0 + 14 + w / 2 + Math.random() * Math.max(1, s.fw - 28 - w);
        for (const it of s.items) {
          if (it.state === "fall" && it.word.ko !== s.target.ko && Math.abs(it.x - x) < (it.w + w) / 2 + 12) {
            it.state = "fade";
            it.t = 0;
          }
        }
      }
      if (x < 0) return false;
      if (word.ko === s.target.ko) {
        s.sinceTarget = 0;
        s.targetShown = true;
      }
      if (s.wave.length && s.wave[0].ko === word.ko) s.wave.shift();
      const speed =
        (44 + progress * 46) *
        Math.max(0.8, Math.min(1.25, s.H / 760)) *
        (s.score >= FAST_FROM ? FAST_SPEED : 1);
      s.items.push({
        word,
        x,
        y: s.boxBottom - 8, // 설명 상자 아래 끝에 반쯤 가려진 채로 나와요
        w,
        h,
        vy: speed * (0.88 + Math.random() * 0.24),
        sway: Math.random() < 0.35 ? 10 + Math.random() * 14 : 0,
        phase: Math.random() * Math.PI * 2,
        state: "fall",
        t: 0,
        hp: s.score >= TOUGH_FROM ? 2 : 1,
        crackT: 0,
      });
      return true;
    };

    const burst = (x: number, y: number, colors: string[], n: number) => {
      const s = g.current;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 80 + Math.random() * 240;
        s.sparks.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.5 + Math.random() * 0.4,
          color: colors[i % colors.length],
        });
      }
    };

    const update = (dt: number) => {
      const s = g.current;
      s.elapsed += dt;
      s.sinceTarget += dt;
      const sec = Math.max(0, Math.ceil(GAME_SECONDS - s.elapsed));
      if (sec !== s.lastSec) {
        s.lastSec = sec;
        setTimeLeft(sec);
      }
      if (s.elapsed >= GAME_SECONDS) {
        finish(true);
        return;
      }

      const speed = 560;
      if (s.keys.left) s.shipX -= speed * dt;
      if (s.keys.right) s.shipX += speed * dt;
      if (s.pointerX !== null)
        s.shipX += (s.pointerX - s.shipX) * Math.min(1, dt * 14);
      s.shipX = Math.max(s.fx0 + 32, Math.min(s.fx0 + s.fw - 32, s.shipX));

      s.fireCd -= dt;
      if (s.firing && s.fireCd <= 0) {
        s.bullets.push({ x: s.shipX, y: s.shipY - 34 });
        s.fireCd = 0.2;
        sfx.laser();
      }
      for (const b of s.bullets) b.y -= 900 * dt;
      s.bullets = s.bullets.filter((b) => b.y > s.boxBottom);

      const progress = s.elapsed / GAME_SECONDS;
      s.spawnIn -= dt;
      const falling = s.items.filter((it) => it.state === "fall").length;
      const late = !s.targetShown && s.sinceTarget >= DUE_SEC;
      if ((s.spawnIn <= 0 && falling < 7) || late) {
        const ok = spawn();
        s.spawnIn = !ok
          ? 0.25
          : g.current.wave.length
            ? 0.8
            : 1.35 - progress * 0.55 + Math.random() * 0.35;
      }

      for (const it of s.items) {
        it.t += dt;
        if (it.state !== "fall") continue;
        it.y += it.vy * dt;
        if (it.crackT > 0) it.crackT += dt;
        const ix = it.x + Math.sin(it.t * 1.4 + it.phase) * it.sway;
        // 설명 상자 뒤에 가려진 낱말은 아직 맞힐 수 없어요
        if (it.y < s.boxBottom + 12) continue;
        for (const b of s.bullets) {
          if (b.y < -20) continue;
          if (
            Math.abs(b.x - ix) < it.w / 2 + 3 &&
            Math.abs(b.y - it.y) < it.h / 2 + 6
          ) {
            b.y = -999;
            // 단단한 정답 낱말: 첫 번째로 맞히면 금만 가요
            if (it.word.ko === s.target.ko && it.hp > 1) {
              it.hp -= 1;
              it.crackT = 0.001;
              sfx.note();
              burst(ix, it.y, ["#FCD34D", "#F59E0B"], 10);
              break;
            }
            it.t = 0;
            if (it.word.ko === s.target.ko) {
              it.state = "hit";
              s.hits += 1;
              s.score += HIT_POINTS;
              setScore(s.score);
              setPop({
                key: performance.now(),
                text: `+${HIT_POINTS}`,
                good: true,
              });
              sfx.hit();
              setFeedback({
                kind: "hit",
                word: it.word,
                key: performance.now(),
              });
              burst(ix, it.y, ["#10B981", "#F59E0B", "#F97316"], 28);
              s.glow = 1;
              pickTarget();
            } else {
              it.state = "bad";
              s.wrong += 1;
              if (s.score > 0) {
                s.score = Math.max(0, s.score - WRONG_POINTS);
                setScore(s.score);
                setPop({
                  key: performance.now(),
                  text: `-${WRONG_POINTS}`,
                  good: false,
                });
              }
              addReview(s.target);
              setFeedback({
                kind: "bad",
                word: it.word,
                key: performance.now(),
              });
              sfx.bad();
              s.shakeT = 0.25;
              burst(ix, it.y, ["#F43F5E", "#FB7185"], 14);
            }
            break;
          }
        }
        if (it.state === "fall" && it.y - it.h / 2 > s.shipY + 10) {
          it.state = "fade";
          it.t = 0;
          if (it.word.ko === s.target.ko) {
            s.missed += 1;
            // 정답 낱말을 놓쳐도 -10점
            if (s.score > 0) {
              s.score = Math.max(0, s.score - WRONG_POINTS);
              setScore(s.score);
              setPop({
                key: performance.now(),
                text: `-${WRONG_POINTS}`,
                good: false,
              });
            }
            addReview(it.word);
            setFeedback({
              kind: "miss",
              word: it.word,
              key: performance.now(),
            });
            sfx.bad();
            pickTarget();
          }
        }
      }
      s.items = s.items.filter((it) => it.state === "fall" || it.t < 0.45);

      for (const p of s.sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
      }
      s.sparks = s.sparks.filter((p) => p.life > 0);
      s.shakeT = Math.max(0, s.shakeT - dt);
      s.glow = Math.max(0, s.glow - dt * 1.4);
      // 별똥별: 4~8초마다 하나
      s.meteorIn -= dt;
      if (s.meteorIn <= 0 && !s.meteor) {
        s.meteor = {
          x: 0.15 + Math.random() * 0.7,
          y: 0.08 + Math.random() * 0.25,
          t: 0,
        };
        s.meteorIn = 4 + Math.random() * 4;
      }
      if (s.meteor) {
        s.meteor.t += dt;
        if (s.meteor.t > 0.9) s.meteor = null;
      }
    };

    const roundRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const render = (now: number) => {
      const s = g.current;
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);

      // 배경: 깊고 차분한 우주. 짙은 남청색 바탕에 옅은 성운, 오른쪽 아래로 큰 행성의 가장자리가 걸쳐 있어요
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0e1530");
      bg.addColorStop(1, "#1a2546");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);
      const haze = (x: number, y: number, r: number, c: string) => {
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, c);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const drift = Math.sin(now / 9000);
      haze(
        s.W * (0.25 + drift * 0.03),
        s.H * 0.3,
        s.W * 0.7,
        "rgba(99,102,241,0.13)",
      );
      haze(
        s.W * (0.8 - drift * 0.03),
        s.H * 0.55,
        s.W * 0.55,
        "rgba(56,189,248,0.07)",
      );

      // 별: 깊이가 세 겹. 가까운 별일수록 크고 빨리 흘러서 앞으로 나아가는 느낌이 나요
      const playing = phaseRef.current === "play";
      for (let i = 0; i < s.dots.length; i++) {
        const d = s.dots[i];
        const v = 0.00006 + d.z * 0.00014;
        if (playing) d.y = (d.y + v * 16) % 1;
        const x = d.x * s.W,
          y = d.y * s.H;
        const tw = 0.8 + 0.2 * Math.sin(now / 800 + i * 1.7);
        ctx.globalAlpha = Math.min(1, (0.12 + d.z * 0.33) * tw + s.glow * 0.25);
        ctx.fillStyle = i % 5 === 0 ? "#c7d2fe" : "#f8fafc";
        ctx.beginPath();
        ctx.arc(x, y, 0.5 + d.z * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 별똥별
      if (s.meteor) {
        const m = s.meteor;
        const k = m.t / 0.9;
        const hx = (m.x + k * 0.35) * s.W,
          hy = (m.y + k * 0.18) * s.H;
        const tail = ctx.createLinearGradient(hx, hy, hx - 90, hy - 46);
        tail.addColorStop(0, "rgba(255,246,213,0.95)");
        tail.addColorStop(1, "rgba(255,246,213,0)");
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.strokeStyle = tail;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - 90, hy - 46);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 정답을 맞히면 하늘이 잠깐 금빛으로 환해져요
      if (s.glow > 0) {
        const gl = ctx.createRadialGradient(
          s.W / 2,
          s.H * 0.45,
          0,
          s.W / 2,
          s.H * 0.45,
          s.W * 0.8,
        );
        gl.addColorStop(0, `rgba(253,230,138,${0.28 * s.glow})`);
        gl.addColorStop(1, "rgba(253,230,138,0)");
        ctx.fillStyle = gl;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      const sx =
        s.shakeT > 0 ? (Math.random() - 0.5) * 8 * (s.shakeT / 0.25) : 0;
      ctx.save();
      ctx.translate(sx, 0);

      // 낱말
      ctx.font = s.font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const it of s.items) {
        const ix =
          it.x +
          Math.sin(it.t * 1.4 + it.phase) * (it.state === "fall" ? it.sway : 0);
        let alpha = 1;
        let scale = 1;
        let fill = "#FFFFFF";
        let line = "#FCD34D";
        let text = "#1E293B";
        if (it.state === "hit") {
          const k = it.t / 0.45;
          alpha = 1 - k;
          scale = 1 + k * 0.35;
          fill = "#10B981";
          line = "#059669";
          text = "#FFFFFF";
        } else if (it.state === "bad") {
          alpha = 1 - it.t / 0.45;
          fill = "#FB7185";
          line = "#E11D48";
          text = "#FFFFFF";
        } else if (it.state === "fall") {
          // 상자 가까이에선 희미하게, 상자를 벗어나면 선명하게
          const k = Math.max(
            0,
            Math.min(1, (it.y - s.boxBottom) / (it.h * 1.4)),
          );
          alpha = 0.22 + 0.78 * k;
        } else if (it.state === "fade") {
          alpha = 1 - it.t / 0.45;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(
          ix +
            (it.state === "bad" ? Math.sin(it.t * 60) * 3 : 0) +
            (it.crackT > 0 && it.crackT < 0.3
              ? Math.sin(it.crackT * 70) * 3
              : 0),
          it.y,
        );
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(2,6,23,0.5)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = fill;
        roundRect(-it.w / 2, -it.h / 2, it.w, it.h, 16);
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.lineWidth = 3;
        ctx.strokeStyle = line;
        ctx.stroke();
        if (it.state === "fall" && it.hp > 1) {
          // 아직 두 번 맞혀야 하는 낱말: 테두리를 두 겹으로
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#F59E0B";
          roundRect(-it.w / 2 + 5, -it.h / 2 + 5, it.w - 10, it.h - 10, 11);
          ctx.stroke();
        }
        if (it.crackT > 0) {
          // 한 번 맞은 낱말: 금이 가요
          ctx.strokeStyle = "#B45309";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-it.w * 0.18, -it.h / 2);
          ctx.lineTo(-it.w * 0.05, -it.h * 0.12);
          ctx.lineTo(-it.w * 0.16, it.h * 0.08);
          ctx.lineTo(-it.w * 0.02, it.h / 2);
          ctx.moveTo(-it.w * 0.05, -it.h * 0.12);
          ctx.lineTo(it.w * 0.1, -it.h * 0.22);
          ctx.stroke();
        }
        ctx.fillStyle = text;
        ctx.fillText(it.word.ko, 0, 2);
        ctx.restore();
      }

      // 총알
      const imgs = s.imgs;
      for (const b of s.bullets) {
        if (imgs?.laser.complete && imgs.laser.naturalWidth)
          ctx.drawImage(imgs.laser, b.x - 3.5, b.y - 14, 7, 28);
        else {
          ctx.fillStyle = "#3B82F6";
          ctx.fillRect(b.x - 2, b.y - 12, 4, 24);
        }
      }

      // 비행기
      if (phaseRef.current !== "end") {
        const shipW = 68;
        const shipH = 52;
        if (imgs?.flame.complete && imgs.flame.naturalWidth) {
          const fl = 0.85 + Math.sin(now / 50) * 0.15;
          ctx.drawImage(
            imgs.flame,
            s.shipX - 7,
            s.shipY + shipH / 2 - 6,
            14,
            30 * fl,
          );
        }
        if (imgs?.ship.complete && imgs.ship.naturalWidth) {
          ctx.drawImage(
            imgs.ship,
            s.shipX - shipW / 2,
            s.shipY - shipH / 2,
            shipW,
            shipH,
          );
        }
      }

      for (const p of s.sparks) {
        ctx.globalAlpha = Math.max(0, p.life / 0.9);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (phaseRef.current === "play") update(dt);
      render(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cat.words, finish]);

  const localX = (e: React.PointerEvent) =>
    e.clientX - areaRef.current!.getBoundingClientRect().left;

  const onPointerDown = (e: React.PointerEvent) => {
    if (phaseRef.current !== "play") return;
    const s = g.current;
    pen.saw(e);
    // 펜슬을 쓰는 기기면 손바닥 터치는 무시, 손가락으로 조종 중이면 두 번째 손가락도 무시해요
    if (pen.isPalm(e) || (e.pointerType === "touch" && s.touchId !== null)) return;
    sfx.unlock();
    if (e.pointerType === "touch") {
      s.touchId = e.pointerId;
      s.touchLastX = e.clientX;
      s.pointerX = null;
    } else {
      s.pointerX = localX(e);
    }
    s.firing = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (phaseRef.current !== "play") return;
    if (e.pointerType === "touch") {
      if (s.touchId !== e.pointerId) return;
      // 손가락 아래에 비행기가 가려지지 않도록 끈 거리만큼 움직여요
      s.shipX += (e.clientX - s.touchLastX) * 1.25;
      s.touchLastX = e.clientX;
    } else {
      s.pointerX = localX(e);
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = g.current;
    // 무시한 터치(손바닥 등)가 떨어질 때는 발사를 멈추지 않아요
    if (e.pointerType === "touch") {
      if (s.touchId !== e.pointerId) return;
      s.touchId = null;
    }
    s.firing = false;
  };

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const accuracy =
    stats && stats.hits + stats.wrong + stats.missed > 0
      ? Math.round(
          (stats.hits / (stats.hits + stats.wrong + stats.missed)) * 100,
        )
      : 0;
  const playing = phase === "play" || phase === "paused";
  const hurry = playing && timeLeft <= 10;

  return (
    <div className="flex h-[calc(100dvh-48px)] flex-col">
      {/* 위쪽 줄: 돌아가기 · 일시정지 · 맞힌 낱말 · 남은 시간 (낱말 쓰기와 같은 모양) */}
      <div className="flex items-center gap-3 pr-[68px]">
        <button
          type="button"
          aria-label="게임 선택으로 돌아가기"
          onClick={onExit}
          className="html-round"
        >
          <ChevronLeft size={30} strokeWidth={2.8} />
        </button>
        {playing && (
          <button
            type="button"
            aria-label="잠시 멈추기"
            onClick={() => setPhaseBoth("paused")}
            className="html-round"
          >
            <Pause size={22} fill="currentColor" strokeWidth={0} />
          </button>
        )}
        <div className="relative ml-auto">
          <span className="pill-box text-slate-700">
            <span className="text-[17px] font-bold text-slate-500">점수</span>
            <span className="font-jua text-[28px] tabular-nums">{score}</span>
          </span>
          {pop && (
            <span
              key={pop.key}
              className={`score-pop absolute -top-6 right-3 font-jua text-[22px] ${pop.good ? "text-emerald-600" : "text-rose-500"}`}
            >
              {pop.text}
            </span>
          )}
        </div>
        <span
          className={`pill-box ${hurry ? "pill-hurry" : ""}`}
          role="timer"
          aria-label={`남은 시간 ${mm}분 ${ss}초`}
        >
          <AlarmClock
            size={28}
            strokeWidth={2.4}
            className={`alarm ${hurry ? "alarm-hurry" : ""}`}
          />
          <span className="font-jua text-[30px] tabular-nums">
            {mm}:<span className={hurry ? "text-rose-500" : ""}>{ss}</span>
          </span>
        </span>
      </div>

      {/* 게임 상자: 설명 아래에서 낱말이 떨어져요 */}
      <div
        ref={areaRef}
        className="relative mt-5 min-h-0 flex-1 overflow-hidden rounded-[28px] border-4 border-amber-200 bg-[#0e1530] shadow-xl"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        {/* 설명 상자: 게임 상자 안 위쪽. 낱말은 이 상자 뒤에서 나와 그라데이션을 지나 떨어져요 */}
        <div className={`pointer-events-none absolute inset-x-0 top-0 z-10 ${phase === "end" ? "hidden" : ""}`}>
          <div className="px-6 pt-10">
            <section
              ref={clueRef}
              className="clue-card flex min-h-[112px] items-center justify-center px-14 py-5 text-center"
            >
              <span aria-hidden className="clue-quote">
                “
              </span>
              {playing ? (
                <ClueText
                  key={target.ko}
                  text={target.desc}
                  className="text-[clamp(22px,3.4vw,30px)]"
                />
              ) : (
                <p className="text-[22px] font-bold text-slate-400">
                  설명을 읽고 맞는 낱말을 맞혀요
                </p>
              )}
            </section>
          </div>
        </div>

        {/* 방금 맞힌·틀린 낱말 알려주기 */}
        {playing && feedback && (
          <div
            key={feedback.key}
            className="toast-up pointer-events-none absolute inset-x-0 px-3"
            style={{ bottom: 12 }}
          >
            <div
              className={`mx-auto flex w-fit max-w-[900px] items-center gap-3 rounded-2xl px-4 py-2.5 shadow-lg ${
                feedback.kind === "hit"
                  ? "bg-emerald-500 text-white"
                  : "bg-white text-slate-800 ring-2 ring-rose-300"
              }`}
            >
              {feedback.kind === "hit" ? (
                <Check size={22} strokeWidth={3} />
              ) : (
                <X size={22} strokeWidth={3} className="text-rose-500" />
              )}
              <span className="text-[16px] font-bold">
                {feedback.kind === "hit"
                  ? "맞았어요"
                  : feedback.kind === "bad"
                    ? "그건"
                    : "놓쳤어요"}
              </span>
              <span className="font-jua text-[24px] leading-none">
                {feedback.word.ko}
              </span>
            </div>
          </div>
        )}

        {/* 일시정지 */}
        {phase === "paused" && (
          <Overlay>
            <h2 className="font-jua text-[32px] text-slate-800">잠시 멈췄어요</h2>
            <MainButton
              onClick={() => setPhaseBoth("play")}
              className="mt-7 w-full"
            >
              계속하기
            </MainButton>
            <SubButton onClick={() => finish(false)} className="mt-2 w-full">
              그만하기
            </SubButton>
          </Overlay>
        )}

        {/* 결과 */}
        {phase === "end" && stats && (
          <ShootResult
            id={id}
            title={stats.full ? `5분 동안 ${stats.hits}개 맞혔어요` : `${stats.hits}개 맞혔어요`}
            score={stats.score}
            hits={stats.hits}
            acc={accuracy}
            review={stats.review}
            onAgain={start}
          />
        )}
      </div>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-white/60 px-4 backdrop-blur-sm">
      <div className="pop-in w-full max-w-[460px] rounded-3xl border-4 border-amber-200 bg-white px-7 py-9 text-center shadow-xl">
        {children}
      </div>
    </div>
  );
}

