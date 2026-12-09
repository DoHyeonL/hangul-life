import { TOPIC_NAMES, type LangId } from "@/data/topic-langs";

// 기획안 4장: 카테고리 그림 둘레에 여러 나라 말로 이름을 붙여요.
// 기획안 20개 외국어를 8개 카드에 2~3개씩 나눠서, 모든 언어가 한 번씩 나와요.
const SPREAD: Record<string, LangId[]> = {
  food: ["vi", "th", "en"],
  work: ["zh", "tl"],
  hobby: ["ja", "ru", "id"],
  school: ["mn", "km"],
  hospital: ["ne", "uz", "tw"],
  office: ["si", "ms"],
  transport: ["bn", "lo", "ur"],
  home: ["hi", "my"],
};

// 자리: 왼쪽 위 모서리, 오른쪽 위 모서리, 왼쪽 옆. 그림 테두리에 살짝 걸치되 옆 카드로는 넘어가지 않아요
const SPOTS = [
  { box: "left-[-1%] bottom-[calc(100%-2.2cqw)] max-w-[50%] origin-bottom-left text-left", rot: -7 },
  { box: "right-[-1%] bottom-[calc(100%-2.6cqw)] max-w-[50%] origin-bottom-right text-right", rot: 6 },
  { box: "left-[-7%] top-[40%] max-w-[64%] origin-left text-left", rot: -5 },
];

export function TopicLangs({ id, color }: { id: string; color: string }) {
  const n = TOPIC_NAMES[id];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-20">
      {SPREAD[id].map((l, j) => {
        const parts = n[l].split(" · ");
        // 두 낱말 카테고리는 자리마다 앞말·뒷말을 번갈아 적어요 (예: 생활 → 음식점 → 생활)
        const word = parts[j % parts.length];
        return (
          <span
            key={l}
            dir="auto"
            className={`absolute ${SPOTS[j].box} font-extrabold leading-[1.15] [paint-order:stroke_fill] [text-wrap:balance]`}
            style={{ color, fontSize: "clamp(13px, 1.95cqw, 20px)", rotate: `${SPOTS[j].rot}deg`, WebkitTextStroke: "0.32em #fff" }}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
}
