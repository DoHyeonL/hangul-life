"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { TOPICS } from "@/data/topics";
import { sfx } from "@/lib/audio";
import { usePreloadImages } from "@/lib/preload";
import { TopicLangs } from "./TopicLangs";

// 카테고리 화면의 큰 그림 (태블릿 너비에서는 늘 큰 파일을 골라요)
const BIG = TOPICS.map((t) => `/img/cat/${t.id}@2x.webp`);

// 카드마다 다른 기울기와 테이프 각도 (스크랩북처럼 손으로 붙인 느낌)
const LOOK = [
  { tilt: -2.4, tape: -4, y: 0, memo: 3 },
  { tilt: 1.2, tape: 3, y: 26, memo: -2.5 },
  { tilt: 0.5, tape: -2, y: -6, memo: -1.5 },
  { tilt: -1.6, tape: 5, y: 18, memo: 2.5 },
  { tilt: 2.1, tape: -6, y: 4, memo: -3 },
  { tilt: -0.8, tape: 2, y: 30, memo: 2 },
  { tilt: -2, tape: 4, y: -4, memo: 3.5 },
  { tilt: 1.5, tape: -3, y: 22, memo: -2 },
];

export function TopicsView() {
  usePreloadImages(BIG);
  return (
    <main className="topics-bg relative min-h-dvh overflow-hidden">
      {/* 하늘에 떠가는 구름 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/cloud-left.webp" alt="" aria-hidden className="cloud-float pointer-events-none absolute left-[3%] top-[7.5rem] w-[22%] max-w-[190px] opacity-90" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/cloud-right.webp" alt="" aria-hidden className="cloud-float cloud-float-b pointer-events-none absolute right-[2%] top-[2.5rem] w-[18%] max-w-[160px] opacity-90" />

      <div className="relative mx-auto max-w-[820px] px-6 pb-20 pt-6 sm:px-10">
        {/* 위쪽 줄 */}
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="처음 화면으로" className="round-btn">
            <ChevronLeft size={30} strokeWidth={2.8} />
          </Link>
        </div>

        <h1 className="home-title mt-8 text-center font-jua text-[clamp(44px,7.4vw,64px)] leading-tight">어디로 가 볼까요?</h1>
        <p className="mx-auto mt-4 w-fit rounded-full bg-white/80 px-6 py-2.5 text-center text-[clamp(17px,2.4vw,21px)] font-semibold text-slate-700 shadow-sm">
          배우고 싶은 곳을 눌러 보세요
        </p>

        <TopicGrid className="mt-12" />
      </div>

    </main>
  );
}

// 홈(한 줄에 4개)에서는 카드가 작아 기울기가 덜 보여서, 좌우로 번갈아 조금 더 기울여요
const TILT_4 = [-4, 3, -2.5, 3.5, 3, -3.5, 2.5, -3];

// 카테고리 8개: 스크랩북처럼 삐뚤빼뚤 붙인 그림 카드 + 테이프 + 찢은 메모지
// compact: 홈에서 한 줄에 4개씩 (카드가 작아져서 기울기·간격·글자를 줄여요)
export function TopicGrid({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <ul className={`${compact ? "topic-grid-4 grid-cols-4 gap-x-[clamp(24px,3.2cqw,36px)] gap-y-[12cqw]" : "grid-cols-2 gap-x-7 gap-y-16 sm:gap-x-10"} grid ${className}`}>
      {TOPICS.map((t, i) => {
        const look = LOOK[i];
        return (
          <li key={t.id} className="tile-in" style={{ animationDelay: `${i * 70}ms`, marginTop: compact ? `${look.y * 0.1}cqw` : look.y }}>
            <Link
              href={`/topics/${t.id}`}
              onClick={() => sfx.unlock()}
              className="topic-tile group relative block w-full"
              style={{ "--tilt": `${compact ? TILT_4[i] : look.tilt}deg` } as React.CSSProperties}
            >
              <span className="paper-card block">
                <span className="block overflow-hidden rounded-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/img/cat/${t.id}.webp`} srcSet={`/img/cat/${t.id}.webp 640w, /img/cat/${t.id}@2x.webp 1254w`} sizes={compact ? "(max-width: 1100px) 24vw, 260px" : "(max-width: 820px) 45vw, 370px"} alt="" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                </span>
              </span>
              {compact && <TopicLangs id={t.id} color={t.lip} />}
              {/* 아래에 붙인 찢은 메모지 */}
              <span className={`memo-wrap absolute ${compact ? "inset-x-[8%] -bottom-[4cqw]" : "inset-x-[10%] -bottom-8"}`} style={{ rotate: `${look.memo}deg` }}>
                <span className="memo block font-jua" style={{ color: t.lip }}>
                  {t.name}
                </span>
              </span>
              <span
                aria-hidden
                className={`washi absolute left-1/2 w-[36%] ${compact ? "top-[-1.6cqw] h-[3.4cqw]" : "top-[-14px] h-[30px]"}`}
                style={{ "--c": t.color, rotate: `${look.tape}deg` } as React.CSSProperties}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
