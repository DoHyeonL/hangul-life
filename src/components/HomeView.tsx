"use client";

import Link from "next/link";
import { TracingTitle } from "./TracingTitle";
import { TOPICS } from "@/data/topics";
import { usePreloadImages } from "@/lib/preload";

// 시작하기 다음 화면(카테고리 목록)의 그림 8장
const TILES = TOPICS.map((t) => `/img/cat/${t.id}.webp`);

// 해 둘레 반짝이 (각도, 크기, 깜박임 시작)
const EXTRA_CLOUDS = [
  { src: "/img/cloud-right.webp", left: "30%", top: "3.5%", width: "11%", o: 0.85, dur: 22, delay: -4, flip: true, b: false },
  { src: "/img/cloud-left.webp", left: "60%", top: "21%", width: "10%", o: 0.75, dur: 26, delay: -9, flip: false, b: true },
  { src: "/img/cloud-right.webp", left: "4%", top: "27%", width: "12.5%", o: 0.8, dur: 20, delay: -2, flip: false, b: false },
  { src: "/img/cloud-left.webp", left: "84%", top: "29%", width: "9%", o: 0.7, dur: 24, delay: -13, flip: true, b: true },
];

// 태블릿 세로 화면 기준 홈. 배경 그림(home.webp, 2:3)의 가운데 빈 하늘에 제목과 시작 버튼을 얹어요.
export function HomeView() {
  usePreloadImages(TILES);
  return (
    <main className="min-h-dvh bg-[#5ab0ee]">
      <div className="relative mx-auto h-dvh w-full max-w-[75dvh] overflow-hidden">
        {/* 그림판: 그림(2:3) 비율을 지키며 화면을 덮어요. 해·구름 위치를 그림 기준 %로 맞추려고 한 상자에 담아요 */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [container-type:inline-size]"
          style={{ width: "max(100%, 66.667dvh)", aspectRatio: "2 / 3" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/home.webp"
            alt="한국 동네 골목에서 여러 나라 엄마와 아이들이 손을 흔들며 인사하는 그림"
            className="absolute inset-0 h-full w-full"
            fetchPriority="high"
          />

          {/* 구름: 그림에서 오려 낸 구름이 천천히 오가요 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/cloud-left.webp" alt="" aria-hidden className="cloud-float pointer-events-none absolute" style={{ left: "2.15%", top: "11.85%", width: "22.07%" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/cloud-right.webp" alt="" aria-hidden className="cloud-float cloud-float-b pointer-events-none absolute" style={{ left: "81.25%", top: "8.33%", width: "18.75%" }} />
          {/* 작은 구름 몇 개 더: 크기·속도·방향을 조금씩 다르게 */}
          {EXTRA_CLOUDS.map((c, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={c.src}
              alt=""
              aria-hidden
              className={`pointer-events-none absolute ${c.b ? "cloud-float cloud-float-b" : "cloud-float"}`}
              style={{ left: c.left, top: c.top, width: c.width, opacity: c.o, scale: c.flip ? "-1 1" : undefined, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}
            />
          ))}
        </div>

        {/* 제목·소개: 시작 버튼 바로 위에 붙여요 (버튼 자리는 그대로) */}
        <section className="absolute inset-x-0 bottom-[calc(56%+24px)] flex flex-col items-center px-6 text-center">
          <TracingTitle text="한글살이" className="w-full max-w-[680px]" />
          <p className="mt-[clamp(12px,2vh,20px)] rounded-full bg-white/80 px-6 py-2.5 text-[clamp(17px,2.6vw,23px)] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
            또박또박 쓰다 보면 쉬워지는 한글
          </p>
        </section>

        <div className="absolute inset-x-0 top-[44%] flex justify-center px-6">
          <Link href="/topics" className="btn-toy">
            시작하기
          </Link>
        </div>
      </div>
    </main>
  );
}
