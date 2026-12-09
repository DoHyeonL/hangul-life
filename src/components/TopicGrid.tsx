"use client";

import Link from "next/link";
import { TOPICS } from "@/data/topics";
import { sfx } from "@/lib/audio";
import { TopicLangs } from "./TopicLangs";

// 카드마다 다른 기울기·높이·테이프·메모지 각도 (스크랩북처럼 손으로 붙인 느낌)
// tilt: 좌우로 번갈아 기울여요, y: 위아래로 조금씩 어긋나게(cqw의 10분의 1)
const LOOK = [
  { tilt: -4, y: 0, tape: -4, memo: 3 },
  { tilt: 3, y: 26, tape: 3, memo: -2.5 },
  { tilt: -2.5, y: -6, tape: -2, memo: -1.5 },
  { tilt: 3.5, y: 18, tape: 5, memo: 2.5 },
  { tilt: 3, y: 4, tape: -6, memo: -3 },
  { tilt: -3.5, y: 30, tape: 2, memo: 2 },
  { tilt: 2.5, y: -4, tape: 4, memo: 3.5 },
  { tilt: -3, y: 22, tape: -3, memo: -2 },
];

// 홈의 장소 8개: 그림 카드 + 테이프 + 찢은 메모지 + 여러 나라 말, 한 줄에 4개씩 두 줄
// 크기는 감싸는 상자 폭(cqw) 기준이라 태블릿 기종이 바뀌어도 비율이 같아요
export function TopicGrid({ className = "" }: { className?: string }) {
  return (
    <ul className={`topic-grid-4 grid grid-cols-4 gap-x-[clamp(24px,3.2cqw,36px)] gap-y-[12cqw] ${className}`}>
      {TOPICS.map((t, i) => {
        const look = LOOK[i];
        return (
          <li key={t.id} className="tile-in" style={{ animationDelay: `${i * 70}ms`, marginTop: `${look.y * 0.1}cqw` }}>
            <Link
              href={`/topics/${t.id}`}
              onClick={() => sfx.unlock()}
              className="topic-tile group relative block w-full"
              style={{ "--tilt": `${look.tilt}deg` } as React.CSSProperties}
            >
              <span className="paper-card block">
                <span className="block overflow-hidden rounded-[14px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/img/cat/${t.id}.webp`}
                    srcSet={`/img/cat/${t.id}.webp 640w, /img/cat/${t.id}@2x.webp 1254w`}
                    sizes="(max-width: 1100px) 24vw, 260px"
                    alt=""
                    className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </span>
              </span>
              <TopicLangs id={t.id} color={t.lip} />
              {/* 아래에 붙인 찢은 메모지 */}
              <span className="memo-wrap absolute inset-x-[8%] -bottom-[4cqw]" style={{ rotate: `${look.memo}deg` }}>
                <span className="memo block font-jua" style={{ color: t.lip }}>
                  {t.name}
                </span>
              </span>
              <span
                aria-hidden
                className="washi absolute left-1/2 top-[-1.6cqw] h-[3.4cqw] w-[36%]"
                style={{ "--c": t.color, rotate: `${look.tape}deg` } as React.CSSProperties}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
