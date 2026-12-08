"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import { syllableStrokes, type Pt } from "@/lib/hangul";
import { buildGuide, GUIDE_W, StrokeTracker } from "@/lib/grading";
import { sfx } from "@/lib/audio";

export type InkStroke = { pts: Pt[]; color: string; width: number };
export type TraceHandle = { redo: () => void; ink: () => InkStroke[] };

// 원본 HTML 색 그대로
const LETTER = "#717578";
const CROSS = "rgba(148,163,184,0.55)";
// 점 크기: 화면에서 지름 약 20px이 되게 하되, 회색 글자를 너무 덮지 않게 반지름 3.4~5 사이로 (글자 칸 100 기준, 회색 획 굵기 7.7)
const dotR = (sizePx: number) => Math.min(5, Math.max(3.4, 10 / (sizePx / 100)));

type Props = {
  char: string;
  ink: string;
  inkWidth: number;
  onDone: () => void;
  onStroke?: () => void;
  onMistake?: () => void;
  // 낱말 전체를 한 칸에 늘어놓을 때: 지금 쓰는 글자만 true
  active?: boolean;
  // 점 번호 보이기 (끄면 점만 보여요)
  numbers?: boolean;
  ref?: Ref<TraceHandle>;
};

function pathOf(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
}

export function TraceBoard({ char, ink, inkWidth, onDone, onStroke, onMistake, active = true, numbers = true, ref }: Props) {
  const strokes = useMemo(() => syllableStrokes(char), [char]);
  const guides = useMemo(() => strokes.map(buildGuide), [strokes]);

  // 화면에 찍을 점: 모든 획의 점을 한꺼번에, 글자 안에서 1번부터 이어서 번호를 매겨요 (원본 HTML 방식)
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
    current: 0,
    size: 0,
    dpr: 1,
    color: ink,
    width: inkWidth,
    active,
    numbers,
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
    st.current.numbers = numbers;
  }, [active, numbers]);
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

        // 주황 점
        const nextCp = s.tracker ? s.tracker.next : 0;
        const pulse = 1.1 * Math.sin(now / 300);
        const DOT_R = s.numbers ? dotR(s.size) : 2.8;
        for (const d of dots) {
          if (d.hidden || s.current >= strokes.length) continue;
          // 겹치는 자리: 앞 획을 다 쓰기 전에는 뒤 획의 점을 숨겨요. 앞 획을 쓰고 나면 그 자리에 뒤 번호가 나타나요
          if (d.under.some((u) => u.stroke >= s.current && u.d < DOT_R * 1.8)) continue;
          const now_ = d.stroke === s.current;
          const passed = d.stroke < s.current || (now_ && d.cp < nextCp);
          const target = s.active && now_ && d.cp === nextCp;
          if (target) {
            ctx.fillStyle = "rgba(234,88,12,0.35)";
            ctx.beginPath();
            ctx.arc(d.p.x, d.p.y, DOT_R + 1.6 + pulse, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(d.p.x, d.p.y, DOT_R, 0, Math.PI * 2);
          ctx.fillStyle = target ? "#f97316" : "#ea580c";
          ctx.strokeStyle = target ? "#c2410c" : passed ? "#9a3412" : "#7c2d12";
          ctx.globalAlpha = !s.active ? 0.45 : d.stroke < s.current ? 0.25 : passed ? 0.55 : now_ ? 1 : 0.8;
          ctx.lineWidth = 0.5;
          ctx.fill();
          ctx.stroke();
          if (!s.numbers) {
            ctx.globalAlpha = 1;
            continue;
          }
          ctx.fillStyle = "#fff";
          ctx.font = `800 ${(d.label > 9 ? 1.0 : 1.25) * DOT_R}px "Pretendard Variable", "Noto Sans KR", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(d.label), d.p.x, d.p.y + DOT_R * 0.06);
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
    if (!s.active || s.current >= strokes.length) return;
    sfx.unlock();
    const p = toUnits(e);
    const tracker = new StrokeTracker(guides[s.current]);
    if (!tracker.canStart(p)) {
      fail();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    s.tracker = tracker;
    s.live = [p];
    sfx.note();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current;
    if (!s.live || !s.tracker) return;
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

  const onUp = () => {
    const s = st.current;
    if (!s.live || !s.tracker) return;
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
  const onCancel = () => {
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
