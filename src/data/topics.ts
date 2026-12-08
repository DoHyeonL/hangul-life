// 카테고리 화면에 쓰는 이름, 한 줄 설명, 색. 그림은 public/img/cat/<id>.webp
export const TOPICS = [
  { id: "food", name: "생활 · 음식점", line: "카페 · 빵집 · 식당 · 미용실", color: "#f97316", lip: "#c2410c" },
  { id: "work", name: "근로", line: "가게 · 회사 · 공장 · 배달", color: "#0ea5e9", lip: "#0369a1" },
  { id: "hobby", name: "여가 · 취미", line: "운동 · 공예 · 음악 · 여행", color: "#22c55e", lip: "#15803d" },
  { id: "school", name: "자녀 교육", line: "학교 · 교실 · 준비물 · 알림장", color: "#eab308", lip: "#a16207" },
  { id: "hospital", name: "병원 · 약국", line: "병원 · 약국 · 치과 · 응급실", color: "#ef4444", lip: "#b91c1c" },
  { id: "office", name: "관공서 · 은행", line: "주민센터 · 은행 · 우체국 · 경찰서", color: "#8b5cf6", lip: "#6d28d9" },
  { id: "transport", name: "교통", line: "버스 · 지하철 · 택시 · 기차", color: "#14b8a6", lip: "#0f766e" },
  { id: "home", name: "집 · 가족", line: "가족 · 부엌 · 거실 · 욕실", color: "#ec4899", lip: "#be185d" },
] as const;

export type Topic = (typeof TOPICS)[number];

export const getTopic = (id: string) => TOPICS.find((t) => t.id === id);
