"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import { syllableStrokes, type Pt } from "@/lib/hangul";
import { buildGuide, GUIDE_W, StrokeTracker } from "@/lib/grading";
import { sfx } from "@/lib/audio";
import { pen } from "@/lib/pen";

export type InkStroke = { pts: Pt[]; color: string; width: number };
export type TraceHandle = { redo: () => void; ink: () => InkStroke[] };

// 원본 HTML 색 그대로
const LETTER = "#717578";
const CROSS = "rgba(148,163,184,0.55)";
// 점 크기: 회색 글자 획(굵기 7.7, 반지름 3.85) 밖으로 튀어나오지 않게 반지름 3.3으로 (글자 칸 100 기준). 다음 점의 번짐도 3.8을 넘지 않아요
const DOT_R = 3.3;

type Props = {
  char: string;
  ink: string;
  inkWidth: number;
  onDone: () => void;
  onStroke?: () => void;
  onMistake?: () => void;
  // 낱말 전체를 한 칸에 늘어놓을 때: 지금 쓰는 글자만 true
  active?: boolean;
  ref?: Ref<TraceHandle>;
};

// 잉크색을 흰색과 섞어 옅게 만들어요 (t: 흰색 비율 0~1)
function mix(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(v + (255 - v) * t);
  return `rgb(${ch(n >> 16)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

function pathOf(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
}

export function TraceBoard({ char, ink, inkWidth, onDone, onStroke, onMistake, active = true, ref }: Props) {
  const strokes = useMemo(() => syllableStrokes(char), [char]);
  const guides = useMemo(() => strokes.map(buildGuide), [strokes]);

  // 화면에 찍을 점: 모든 획의 점을 한꺼번에 찍어요
  const dots = useMemo(() => {
    const out: { p: Pt; stroke: number; cp: number; label: number; hidden: boolean; under: { stroke: number; d: number }[] }[] = [];
    let n = 1;
    guides.forEach((g, si) => {
      g.cps.forEach((idx, ci) => {
        const p = g.samples[idx];
        // 둥근 획(ㅇ)의 끝점은 시작점과 겹쳐서 그리지 않아요
        const hidden = ci > 0 && Math.hypot(p.x - g.samples[0].x, p.y - g.samples[0].y) < 3;
        // 앞 획의 점과 거의 같은 자리인지 (예: ㅌ의 1번과 7번)
        const under = out.filter((o) => !o.hidden && o.stroke < si).map((o) => ({ stroke: o.stroke, d: Math.hypot(o.p.x - p.x, o.p.y - p.y) })).filter((o) => o.d < 11);
        out.push({ p, stroke: si, cp: ci, label: hidden ? 0 : n, hidden, under });
        if (!hidden) n += 1;
      });
    });
    return out;
  }, [guides]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const doneTimer = useRef(0);
  useEffect(() => () => clearTimeout(doneTimer.current), []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const st = useRef({
    ink: [] as { pts: Pt[]; color: string; width: number }[],
    live: null as Pt[] | null,
    tracker: null as StrokeTracker | null,
    pointerId: -1, // 지금 쓰고 있는 손가락·펜 하나만 따라가요
    current: 0,
    size: 0,
    dpr: 1,
    color: ink,
    width: inkWidth,
    active,
  });
  const cb = useRef({ onDone, onStroke, onMistake });
  useEffect(() => {
    cb.current = { onDone, onStroke, onMistake };
    st.current.color = ink;
    st.current.width = inkWidth;
  }, [onDone, onStroke, onMistake, ink, inkWidth]);

  const reset = useCallback(() => {
    const s = st.current;
    s.ink = [];
    s.live = null;
    s.tracker = null;
    s.current = 0;
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => reset(), [char]);
  useEffect(() => {
    st.current.active = active;
  }, [active]);
  useImperativeHandle(ref, () => ({ redo: reset, ink: () => st.current.ink }), [reset]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ro = new ResizeObserver(() => {
      const size = wrap.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      st.current.size = size;
      st.current.dpr = dpr;
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;

    const draw = (now: number) => {
      const s = st.current;
      if (s.size) {
        const k = (s.size * s.dpr) / 100;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // 십자 보조선
        ctx.strokeStyle = CROSS;
        ctx.lineWidth = 0.4;
        ctx.setLineDash([1.6, 1.6]);
        ctx.beginPath();
        ctx.moveTo(50, 2);
        ctx.lineTo(50, 98);
        ctx.moveTo(2, 50);
        ctx.lineTo(98, 50);
        ctx.stroke();
        ctx.setLineDash([]);

        // 회색 글자
        ctx.strokeStyle = LETTER;
        ctx.lineWidth = GUIDE_W;
        for (const stroke of strokes) {
          pathOf(ctx, stroke.pts);
          ctx.stroke();
        }

        // 점: 고른 잉크색을 조금 옅게 한 동그라미 (번호 없이). 잉크색을 바꾸면 점 색도 같이 바뀌어요
        const nextCp = s.tracker ? s.tracker.next : 0;
        const pulse = 0.3 * Math.sin(now / 300);
        for (const d of dots) {
          if (d.hidden || s.current >= strokes.length) continue;
          // 겹치는 자리: 앞 획을 다 쓰기 전에는 뒤 획의 점을 숨겨요
          if (d.under.some((u) => u.stroke >= s.current && u.d < DOT_R * 1.8)) continue;
          const now_ = d.stroke === s.current;
          const passed = d.stroke < s.current || (now_ && d.cp < nextCp);
          const target = s.active && now_ && d.cp === nextCp;
          if (target) {
            ctx.fillStyle = mix(s.color, 0.55);
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.arc(d.p.x, d.p.y, DOT_R + 0.2 + pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.beginPath();
          ctx.arc(d.p.x, d.p.y, DOT_R, 0, Math.PI * 2);
          ctx.fillStyle = mix(s.color, target ? 0.15 : 0.4);
          ctx.globalAlpha = !s.active ? 0.45 : d.stroke < s.current ? 0.3 : passed ? 0.55 : 1;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // 내가 쓴 획
        for (const it of s.ink) {
          ctx.strokeStyle = it.color;
          ctx.lineWidth = it.width;
          pathOf(ctx, it.pts);
          ctx.stroke();
        }
        if (s.live && s.live.length > 1) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.width;
          pathOf(ctx, s.live);
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [strokes, dots]);

  const shake = () => {
    wrapRef.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(6px)" },
        { transform: "translateX(-3px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 360, easing: "ease-out" },
    );
  };

  const fail = () => {
    st.current.live = null;
    st.current.tracker = null;
    sfx.wrong();
    shake();
    cb.current.onMistake?.();
  };

  const toUnits = (e: React.PointerEvent): Pt => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current;
    pen.saw(e);
    // 획을 쓰는 중에 닿은 다른 손가락·손바닥, 펜슬을 쓰는 기기의 손 터치는 무시해요
    if (s.live || pen.isPalm(e)) return;
    if (!s.active || s.current >= strokes.length) return;
    sfx.unlock();
    const p = toUnits(e);
    const tracker = new StrokeTracker(guides[s.current]);
    if (!tracker.canStart(p)) {
      fail();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    s.pointerId = e.pointerId;
    s.tracker = tracker;
    s.live = [p];
    sfx.note();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current;
    if (!s.live || !s.tracker || e.pointerId !== s.pointerId) return;
    const p = toUnits(e);
    const last = s.live[s.live.length - 1];
    const d = Math.hypot(p.x - last.x, p.y - last.y);
    if (d < 0.35) return;
    s.live.push(p);
    // 빠르게 그어도 점을 놓치지 않도록 사이를 채워서 확인해요
    const steps = Math.ceil(d / 1.5);
    for (let k = 1; k <= steps; k++) {
      const q = { x: last.x + ((p.x - last.x) * k) / steps, y: last.y + ((p.y - last.y) * k) / steps };
      const r = s.tracker.move(q);
      if (r === "hit") sfx.note();
      else if (r === "off" || r === "skip") return fail();
    }
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current;
    if (!s.live || !s.tracker || e.pointerId !== s.pointerId) return;
    if (s.tracker.done) {
      s.ink.push({ pts: s.live, color: s.color, width: s.width });
      s.live = null;
      s.tracker = null;
      s.current += 1;
      sfx.stroke();
      cb.current.onStroke?.();
      if (s.current >= strokes.length) doneTimer.current = window.setTimeout(() => cb.current.onDone(), 380);
    } else {
      fail();
    }
  };

  // 손바닥 인식·제스처 등으로 브라우저가 터치를 끊으면 실수로 세지 않고 그 획만 지워요
  const onCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== st.current.pointerId) return;
    st.current.live = null;
    st.current.tracker = null;
  };

  return (
    <div ref={wrapRef} className="relative aspect-square w-full">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full touch-none select-none ${active ? "cursor-crosshair" : "pointer-events-none"}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        aria-label={char}
        role="img"
      />
    </div>
  );
}
