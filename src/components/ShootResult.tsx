"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { Word } from "@/data/words";
import { Star, useCountUp } from "./WriteResult";

// 단어 맞추기 게임 결과: 한글 바르게 쓰기 결과와 같은 구성 (별 → 제목 → 숫자 세 칸 → 다시 볼 낱말 → 버튼)
export function ShootResult({
  id,
  title,
  score,
  hits,
  acc,
  review,
  onAgain,
}: {
  id: string;
  title: string;
  score: number;
  hits: number;
  acc: number;
  review: Word[];
  onAgain: () => void;
}) {
  const shown = useCountUp(score);
  const stars = hits === 0 ? 0 : acc >= 90 ? 3 : acc >= 70 ? 2 : 1;

  return (
    <div className="write-paper fixed inset-0 z-50 overflow-y-auto">
      <div className="relative mx-auto flex min-h-dvh max-w-[820px] flex-col px-6 pb-8 pt-12 sm:px-10">
        <div className="flex items-end justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <Star key={i} i={i} on={i < stars} />
          ))}
        </div>
        <h1 className="fade-in mt-4 text-center font-jua text-[clamp(36px,5.6vw,48px)] leading-tight text-orange-600">
          {title}
        </h1>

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
            <dt className="text-[17px] font-bold text-slate-500">맞힌 낱말</dt>
            <dd className="mt-1 font-jua text-[48px] leading-none tabular-nums text-emerald-600">
              {hits}
              <span className="ml-1 text-[24px] text-slate-500">개</span>
            </dd>
          </div>
        </dl>

        <section className="html-card mt-6 flex min-h-0 flex-1 flex-col px-6 pb-6 pt-5">
          <h2 className="font-jua text-[26px] text-slate-800">다시 볼 낱말</h2>
          {review.length === 0 ? (
            <p className="flex flex-1 items-center justify-center text-center text-[22px] font-bold text-slate-500">
              틀리거나 놓친 낱말이 없어요
            </p>
          ) : (
            <ul className="mt-3 max-h-[44dvh] divide-y-2 divide-dashed divide-amber-100 overflow-y-auto pr-1">
              {review.map((w, i) => (
                <li
                  key={w.ko}
                  className="tile-in flex items-baseline gap-5 py-3.5"
                  style={{ animationDelay: `${500 + i * 80}ms` }}
                >
                  <span className="w-[120px] shrink-0 font-jua text-[28px] leading-tight text-slate-800">
                    {w.ko}
                  </span>
                  <span className="text-[18px] leading-[1.5] text-slate-600">
                    {w.desc}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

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
    </div>
  );
}
