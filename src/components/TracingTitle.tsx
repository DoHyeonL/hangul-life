"use client";

import { syllableStrokes, type Pt } from "@/lib/hangul";
import { buildGuide, GUIDE_W } from "@/lib/grading";

const d = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

// 쓰기 칸 위에 제목이 주황 획으로 한 획씩 써지는 제목
export function TracingTitle({ text, className = "" }: { text: string; className?: string }) {
  let n = 0;
  return (
    <div className={`html-card flex justify-center gap-2 p-4 ${className}`}>
      <h1 className="sr-only">{text}</h1>
      {Array.from(text).map((c, i) => {
        const strokes = syllableStrokes(c);
        return (
          <svg key={i} viewBox="0 0 100 100" className="aspect-square w-1/4 rounded-2xl border-2 border-amber-100" aria-hidden>
            <path d="M50 3V97M3 50H97" stroke="rgba(148,163,184,0.45)" strokeWidth={0.5} strokeDasharray="1.6 1.6" />
            {strokes.map((s, j) => (
              <path key={j} d={d(s.pts)} fill="none" stroke="#e2e8f0" strokeWidth={GUIDE_W} strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {strokes.map((s, j) => (
              <path
                key={`i${j}`}
                d={d(s.pts)}
                pathLength={1}
                fill="none"
                stroke="#f97316"
                strokeWidth={4.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ink-draw"
                style={{ animationDelay: `${250 + n++ * 130}ms`, animationDuration: "0.26s" }}
              />
            ))}
            {strokes.map((s, j) => {
              const p = buildGuide(s).samples[0];
              return <circle key={`c${j}`} cx={p.x} cy={p.y} r={2.4} fill="#ea580c" />;
            })}
          </svg>
        );
      })}
    </div>
  );
}
