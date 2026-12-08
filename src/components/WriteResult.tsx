"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { Word } from "@/data/words";
import { syllableStrokes, type Pt } from "@/lib/hangul";
import { GUIDE_W } from "@/lib/grading";
import type { InkStroke } from "./TraceBoard";

type Done = { word: Word; mistakes: number; ink: InkStroke[][] };

const d = (pts: Pt[]) =>
  pts
    .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join("");

// 점수가 0부터 차오르는 숫자
export function useCountUp(target: number, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

// 내가 직접 쓴 글씨를 회색 글자 위에 다시 그려 보여줘요
function MyWriting({
  word,
  ink,
  delay,
}: {
  word: Word;
  ink: InkStroke[][];
  delay: number;
}) {
  const chars = Array.from(word.ko);
  let n = 0;
  return (
    <div className="flex justify-center gap-1">
      {chars.map((c, i) => (
        <svg
          key={i}
          viewBox="0 0 100 100"
          className="aspect-square w-full max-w-[96px]"
          aria-hidden
        >
          {syllableStrokes(c).map((s, j) => (
            <path
              key={j}
              d={d(s.pts)}
              fill="none"
              stroke="#f1f5f9"
              strokeWidth={GUIDE_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {(ink[i] ?? []).map((s, j) => (
            <path
              key={j}
              d={d(s.pts)}
              pathLength={1}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ink-draw"
              style={{ animationDelay: `${delay + n++ * 90}ms` }}
            />
          ))}
        </svg>
      ))}
    </div>
  );
}

export function Star({ on, i }: { on: boolean; i: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`star-pop ${i === 1 ? "h-24 w-24 mb-3" : "h-[72px] w-[72px]"}`}
      style={{ animationDelay: `${250 + i * 220}ms` }}
      aria-hidden
    >
      <path
        d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
        fill={on ? "#fbbf24" : "#fde68a"}
        stroke={on ? "#f59e0b" : "#fcd34d"}
        strokeWidth={1.4}
        strokeLinejoin="round"
        opacity={on ? 1 : 0.55}
      />
    </svg>
  );
}

export function WriteResult({
  id,
  title,
  score,
  acc,
  done,
  skipped,
  onAgain,
}: {
  id: string;
  title: string;
  score: number;
  acc: number;
  done: Done[];
  skipped: Word[];
  onAgain: () => void;
}) {
  const shown = useCountUp(score);
  const stars = done.length === 0 ? 0 : acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
  const perfect = done.filter((x) => x.mistakes === 0).length;

  return (
    <main className="write-paper relative min-h-dvh">
      <div className="relative mx-auto flex min-h-dvh max-w-[820px] flex-col px-6 pb-8 pt-12 sm:px-10">
        {/* 별 + 제목 */}
        <div className="flex items-end justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <Star key={i} i={i} on={i < stars} />
          ))}
        </div>
        <h1 className="fade-in mt-4 text-center font-jua text-[clamp(36px,5.6vw,48px)] leading-tight text-orange-600">
          {title}
        </h1>

        {/* 숫자 세 개 */}
        <dl className="mt-8 grid grid-cols-3 gap-4">
          <div className="html-card flex flex-col items-center py-5">
            <dt className="text-[17px] font-bold text-slate-500">점수</dt>
            <dd className="mt-1 font-jua text-[48px] leading-none tabular-nums text-orange-600">
              {shown}
            </dd>
          </div>
          <div className="html-card flex flex-col items-center py-5">
            <dt className="text-[17px] font-bold text-slate-500">정확도</dt>
            <dd className="mt-1 font-jua text-[48px] leading-none tabular-nums text-slate-800">
              {acc}%
            </dd>
          </div>
          <div className="html-card flex flex-col items-center py-5">
            <dt className="text-[17px] font-bold text-slate-500">다 쓴 낱말</dt>
            <dd className="mt-1 font-jua text-[48px] leading-none tabular-nums text-slate-800">
              {done.length}
              <span className="ml-1 text-[24px] text-slate-500">개</span>
            </dd>
            <dd className="mt-2 text-[15px] font-bold text-emerald-600">
              그중 한 번에 {perfect}개
            </dd>
          </div>
        </dl>

        {/* 내가 쓴 낱말: 남은 화면을 모두 써요 */}
        <section className="html-card mt-6 flex min-h-0 flex-1 flex-col px-6 pb-6 pt-5">
          <h2 className="font-jua text-[26px] text-slate-800">내가 쓴 낱말</h2>
          {done.length === 0 && skipped.length === 0 ? (
            <p className="flex flex-1 items-center justify-center text-center text-[22px] font-bold text-slate-500">
              다음에는 한 낱말부터 끝까지 써 봐요
            </p>
          ) : (
            <ul className="mt-4 grid max-h-[40dvh] grid-cols-2 gap-4 overflow-y-auto pr-1 sm:grid-cols-3">
              {done.map((x, i) => (
                <li
                  key={`${x.word.ko}-${i}`}
                  className="tile-in relative rounded-2xl border-2 border-amber-100 bg-amber-50/50 px-3 pb-3 pt-4"
                  style={{ animationDelay: `${600 + i * 120}ms` }}
                >
                  <MyWriting word={x.word} ink={x.ink} delay={800 + i * 160} />
                  <p className="mt-2 text-center font-jua text-[24px] leading-none text-slate-700">
                    {x.word.ko}
                  </p>
                  {x.mistakes === 0 && (
                    <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[13px] font-bold text-white">
                      한 번에
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {skipped.length > 0 && (
            <div className="mt-5 border-t-2 border-dashed border-amber-100 pt-4">
              <h3 className="font-jua text-[22px] text-slate-700">
                다시 볼 낱말
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2.5">
                {[...new Set(skipped.map((w) => w.ko))].map((ko) => (
                  <li
                    key={ko}
                    className="rounded-full border-2 border-amber-200 bg-white px-4 py-1.5 font-jua text-[22px] text-slate-800"
                  >
                    {ko}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 버튼 */}
        <div className="mt-7 grid grid-cols-2 gap-5">
          <Link
            href={`/topics/${id}`}
            className="btn-toy btn-toy-sm btn-toy-sky flex items-center justify-center"
          >
            다른 놀이 고르기
          </Link>
          <button
            type="button"
            onClick={onAgain}
            className="btn-toy btn-toy-sm flex items-center justify-center gap-2"
          >
            <RotateCcw size={26} strokeWidth={2.8} />
            다시 하기
          </button>
        </div>
      </div>
    </main>
  );
}
