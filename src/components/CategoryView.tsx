"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getCategory } from "@/data/words";
import { getTopic } from "@/data/topics";
import { sfx } from "@/lib/audio";

// 낱말을 흩어 놓을 때 쓰는 고정된 값 (새로고침해도 모양이 같아요)
function jitter(i: number) {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  return a - Math.floor(a);
}

const GAP = 16;

// 쪽지 하나의 대략 너비: 글자 수 × 글자 크기 + 좌우 안쪽 여백
const chipWidth = (ko: string, fs: number) => ko.length * fs * 1.02 + fs * 1.5 + GAP;

// 낱말 순서를 지키면서 줄마다 너비가 비슷해지도록 나눠요 (가장 긴 줄을 가장 짧게)
function balance<T>(items: T[], widths: number[], rowsN: number): T[][] {
  const n = items.length;
  const pre = [0];
  for (const w of widths) pre.push(pre[pre.length - 1] + w);
  const cost = (a: number, b: number) => pre[b] - pre[a];
  const best: number[][] = Array.from({ length: rowsN + 1 }, () => Array(n + 1).fill(Infinity));
  const cut: number[][] = Array.from({ length: rowsN + 1 }, () => Array(n + 1).fill(0));
  best[0][0] = 0;
  for (let k = 1; k <= rowsN; k++)
    for (let j = 1; j <= n; j++)
      for (let i = k - 1; i < j; i++) {
        const v = Math.max(best[k - 1][i], cost(i, j));
        if (v < best[k][j]) {
          best[k][j] = v;
          cut[k][j] = i;
        }
      }
  const out: T[][] = [];
  let j = n;
  for (let k = rowsN; k > 0; k--) {
    const i = cut[k][j];
    out.unshift(items.slice(i, j));
    j = i;
  }
  return out.filter((r) => r.length);
}

// 카테고리를 고른 뒤 보는 화면: 위에 그림, 가운데 두 놀이 버튼, 아래에 이번에 나올 낱말
export function CategoryView({ id }: { id: string }) {
  const cat = getCategory(id)!;
  const topic = getTopic(id)!;
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chips = cat.words.map((w, i) => {
    const size = jitter(i + 50);
    return { w, i, fs: size > 0.7 ? 32 : size > 0.35 ? 27 : 23 };
  });
  const widths = chips.map((c) => chipWidth(c.w.ko, c.fs));
  const total = widths.reduce((a, b) => a + b, 0);
  const rowsN = boxW ? Math.max(1, Math.ceil(total / (boxW * 0.8))) : 6;
  const rows = balance(chips, widths, rowsN);

  return (
    <main className="min-h-dvh bg-[#f3f9ff]">
      {/* 그림: 화면 위를 가로 끝까지 가득 채워요 */}
      <section className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/cat/${id}@2x.webp`} srcSet={`/img/cat/${id}.webp 640w, /img/cat/${id}@2x.webp 1254w`} sizes="100vw" alt={`${topic.name} 그림`} fetchPriority="high" className="block aspect-square max-h-[56dvh] w-full object-cover object-top" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#f3f9ff]" />
          <div className="absolute inset-x-0 top-0 mx-auto flex max-w-[820px] items-center justify-between px-6 pt-6 sm:px-10">
            <Link href="/topics" aria-label="카테고리로 돌아가기" className="round-btn">
              <ChevronLeft size={30} strokeWidth={2.8} />
            </Link>
          </div>
      </section>
      <div className="mx-auto max-w-[820px]">

        <div className="px-6 sm:px-10">
          <div className="mt-4 text-center">
            <h1 className="relative inline-block px-3 font-jua text-[clamp(40px,6.4vw,56px)] leading-tight text-slate-800">
              <span aria-hidden className="marker" style={{ "--c": topic.color } as React.CSSProperties} />
              <span className="relative">{topic.name}</span>
            </h1>
            <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[clamp(18px,2.6vw,22px)] font-bold text-slate-600">
              {topic.line.split(" · ").map((place, i) => (
                <li key={place} className="flex items-center gap-2.5">
                  {i > 0 && <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: topic.color }} />}
                  {place}
                </li>
              ))}
            </ul>
          </div>

          {/* 놀이 고르기 */}
          <div className="mt-7 grid grid-cols-2 gap-5 sm:gap-7">
            <Link href={`/write/${id}`} onClick={() => sfx.unlock()} className="btn-toy btn-toy-sm">
              쓰기 게임
            </Link>
            <Link href={`/shoot/${id}`} onClick={() => sfx.unlock()} className="btn-toy btn-toy-sm btn-toy-sky">
              슈팅 게임
            </Link>
          </div>

        </div>

      </div>

      {/* 이번에 나올 낱말: 화면 끝까지 닿는 찢은 종이 위에 자유롭게 흩어 놓아요 */}
      <section className="sheet-wrap mt-12 w-full">
        <div className="memo-sheet">
          <div ref={boxRef} className="mx-auto w-full max-w-[1100px] space-y-7">
            {rows.map((row, ri) => (
              <ul key={ri} className="flex flex-wrap items-center justify-center gap-x-4 gap-y-6">
                {row.map(({ w, i, fs }) => {
                  const r = (jitter(i) - 0.5) * 8;
                  const lift = (jitter(i + 90) - 0.5) * 12;
                  return (
                    <li key={w.ko} style={{ transform: `translateY(${lift}px) rotate(${r}deg)` }}>
                      <span className="word-chip whitespace-nowrap font-jua" style={{ fontSize: fs, "--c": topic.color } as React.CSSProperties}>
                        {w.ko}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
