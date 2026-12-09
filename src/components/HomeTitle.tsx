import { Single_Day } from "next/font/google";

// 제목 손글씨 글꼴 (싱글데이)
const hand = Single_Day({ weight: "400", subsets: ["latin"], display: "swap", preload: false });

// 기획안(PPT) 1장 색: 모두의=노랑, 첫 한글!=갈색, 우리의=초록, 둘째 한글!=빨강, 느낌표·모우한=남색
const NAVY = "#44546A";
const WORDS: { t: string; c: string; tail: string; tc: string; r: number; y: number }[] = [
  { t: "모두", c: "#FFC000", tail: "의", tc: "#FFC000", r: -6, y: 0.04 },
  { t: "한글", c: "#843C0C", tail: "!", tc: NAVY, r: 4, y: -0.07 },
  { t: "우리", c: "#70AD47", tail: "의", tc: "#70AD47", r: -3, y: 0.06 },
  { t: "한글", c: "#C00000", tail: "!", tc: NAVY, r: 5, y: -0.04 },
];

// 홈 제목: 줄 공책 종이 한 장에 이름(모우한), 슬로건, 설명을 적어요
export function HomeTitle() {
  return (
    <div className="relative w-[84cqw] -rotate-2">
      <div className="sheet-wrap">
      <div className="memo-sheet !px-[4cqw] !pb-[4cqw] !pt-[5.6cqw] text-center">
        <h1 className={hand.className}>
          {/* 모우한 뒤에 노란 형광펜을 한 번 그은 자국 */}
          <span className="relative inline-block text-[16cqw] leading-[0.95]" style={{ color: NAVY }}>
            <span aria-hidden className="absolute inset-x-[-4%] bottom-[0.1em] h-[0.36em] -rotate-1 rounded-[0.1em] bg-[#FFC000] opacity-45" />
            <span className="relative">모우한</span>
          </span>
          <span className="mt-[1.4cqw] block text-[5.8cqw] leading-none">
            {WORDS.map((w, i) => (
              <span key={i}>
                {i > 0 && " "}
                <span className="inline-block" style={{ transform: `translateY(${w.y}em) rotate(${w.r}deg)` }}>
                  <span style={{ color: w.c }}>{w.t}</span>
                  <span style={{ color: w.tc, fontSize: w.tail === "의" ? "0.62em" : undefined }}>{w.tail}</span>
                </span>
              </span>
            ))}
          </span>
        </h1>
        <p className="mx-auto mt-[3cqw] max-w-[30em] text-[clamp(15px,2.5cqw,22px)] font-medium leading-[1.6] tracking-[-0.01em] text-slate-600">
          모두가 한글을 바르고 재미있게 배우면 좋겠습니다.
          <br />
          다양한 장소에서 사용되는 한글 단어를 쓰고, 뜻을 익혀봅니다.
        </p>
      </div>
      </div>
    </div>
  );
}
