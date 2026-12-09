"use client";

import { HomeTitle } from "./HomeTitle";
import { TopicGrid } from "./TopicsView";
import { TOPICS } from "@/data/topics";
import { usePreloadImages } from "@/lib/preload";

// 카테고리를 누르면 바로 보는 큰 그림 8장을 미리 받아 둬요
const BIG = TOPICS.map((t) => `/img/cat/${t.id}@2x.webp`);

// 배경 그림(home.webp, 2:3)을 둘로 나눠 써요. 가족(아래 40%)은 빼요
// SKY: 위에서 42%까지(하늘·나무·해·구름) → 화면 위쪽
// TOWN: 42~60%(지붕·골목·버스) → 화면 맨 아래 띠
const SKY = 0.42;
const TOWN = 0.18;

// 그림 위를 천천히 오가는 작은 구름 (크기·속도·방향을 조금씩 다르게)
const EXTRA_CLOUDS = [
  { src: "/img/cloud-right.webp", left: "30%", top: "3.5%", width: "11%", o: 0.85, dur: 22, delay: -4, flip: true, b: false },
  { src: "/img/cloud-left.webp", left: "60%", top: "21%", width: "10%", o: 0.75, dur: 26, delay: -9, flip: false, b: true },
  { src: "/img/cloud-right.webp", left: "4%", top: "27%", width: "12.5%", o: 0.8, dur: 20, delay: -2, flip: false, b: false },
  { src: "/img/cloud-left.webp", left: "84%", top: "29%", width: "9%", o: 0.7, dur: 24, delay: -13, flip: true, b: true },
];

// 홈: 동네 그림(하늘·구름·건물) 위에 공책 종이 제목, 그 아래에서 바로 장소를 골라요 (한 줄에 4개씩 두 줄)
export function HomeView() {
  usePreloadImages(BIG);
  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#9fd3f5]">
      {/* 위쪽 하늘: 아래 끝은 바탕 하늘색으로 흐려요 */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ aspectRatio: `2 / ${3 * SKY}` }}>
        <div className="relative w-full" style={{ aspectRatio: "2 / 3" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/home.webp" alt="" className="absolute inset-0 h-full w-full" fetchPriority="high" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/cloud-left.webp" alt="" className="cloud-float absolute" style={{ left: "2.15%", top: "11.85%", width: "22.07%" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/cloud-right.webp" alt="" className="cloud-float cloud-float-b absolute" style={{ left: "81.25%", top: "8.33%", width: "18.75%" }} />
          {EXTRA_CLOUDS.map((c, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={c.src}
              alt=""
              className={`absolute ${c.b ? "cloud-float cloud-float-b" : "cloud-float"}`}
              style={{ left: c.left, top: c.top, width: c.width, opacity: c.o, scale: c.flip ? "-1 1" : undefined, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}
            />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent to-[#9fd3f5]" />
      </div>

      {/* 맨 아래 동네 띠: 위 끝은 하늘색에서 이어지게 흐려요 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{
          aspectRatio: `2 / ${3 * TOWN}`,
          backgroundImage: "url(/img/home.webp)",
          backgroundSize: "100% auto",
          backgroundPosition: `0 ${(SKY / (1 - TOWN)) * 100}%`,
        }}
      >
        <div className="absolute inset-x-0 top-0 h-[35%] bg-gradient-to-b from-[#9fd3f5] to-transparent" />
      </div>

      {/* 내용 폭을 화면 높이에 맞춰 정해서(아이패드 미니~프로, 서페이스, 가로 화면) 한 화면에 꽉 차게 놓아요.
          제목·카드 크기는 이 폭(cqw) 기준이라 기종이 바뀌어도 비율이 같아요 */}
      <div className="relative flex min-h-dvh flex-col items-center justify-center py-[5dvh]">
        <div className="flex flex-col items-center [container-type:inline-size]" style={{ width: "min(calc(100vw - 2 * max(32px, 4vw)), calc((100dvh - 10dvh) * 0.86))" }}>
          <HomeTitle />
          <TopicGrid compact className="mt-[10cqw] w-full" />
        </div>
      </div>
    </main>
  );
}
