// 획 채점 규칙
// 좌표는 음절 한 칸을 0~100으로 본 값이에요. (원본 HTML 700px 캔버스라면 1 = 7px)
//
// 1. 시작: 그 획의 첫 점 둘레 R_START 안에서 펜을 대야 해요.
// 2. 통과 점: 시작점, 꺾이는 곳, 끝점, 그리고 긴 획·둥근 획에는 MAX_GAP마다 점을 둬요.
//    점은 순서대로 R_HIT 안을 지나야 하고, 다음 점을 지나기 전에는 진행이 그 점에서 멈춰요.
//    그래서 꺾이는 곳을 대각선으로 질러가면 인정되지 않아요.
// 3. 벗어남: 지금 써야 할 구간의 중심선에서 R_OFF보다 멀어지면 그 획을 다시 써요.
//    (회색 글자 굵기의 절반이 GUIDE_W/2 = 3.9라서, 글자 바깥으로 약 4만큼 여유가 있어요)
// 4. 건너뜀: 다음 점을 지나지 않고 그 뒤 구간으로 가면 꺾는 곳을 놓친 걸로 봐요.
// 5. 끝: 마지막 점까지 지난 뒤에 펜을 떼야 그 획이 완성돼요.
// 6. 방향: 점을 순서대로 지나야 하므로 거꾸로 쓰면 시작점 오류가 나요.
//
// 다른 오픈소스(Hanzi Writer, MIT)는 펜을 뗀 뒤 모양 전체를 비교하는 방식이에요.
// 여기서는 원본 HTML처럼 점을 순서대로 지나는 방식을 써서, 꺾는 위치와 방향을 더 엄격하게 봐요.

import { dist, resample, type Pt, type Stroke } from "@/lib/hangul";

export const GUIDE_W = 7.7; // 회색 글자 굵기 (원본 HTML 54px / 700px)
export const R_START = 7;
export const R_HIT = 6.5;
export const R_OFF = 8;
const MAX_GAP = 30;
const MIN_GAP = 6;
const CORNER_DEG = 35;

export type Guide = {
  samples: Pt[]; // 1 간격으로 다시 찍은 중심선
  cps: number[]; // 통과해야 하는 점의 samples 위치
};

export type MoveResult = "ok" | "hit" | "off" | "skip";

export function buildGuide(stroke: Stroke): Guide {
  const samples = resample(stroke.pts, 1);
  const last = samples.length - 1;

  // 원래 꼭짓점 중 크게 꺾이는 곳
  const marks = [0];
  let acc = 0;
  for (let i = 1; i < stroke.pts.length - 1; i++) {
    const a = stroke.pts[i - 1];
    const b = stroke.pts[i];
    const c = stroke.pts[i + 1];
    acc += dist(a, b);
    const a1 = Math.atan2(b.y - a.y, b.x - a.x);
    const a2 = Math.atan2(c.y - b.y, c.x - b.x);
    let turn = Math.abs(a2 - a1);
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    if ((turn * 180) / Math.PI >= CORNER_DEG) marks.push(Math.min(last, Math.round(acc)));
  }
  marks.push(last);

  // 너무 멀면 사이에 점을 더 넣어요
  const filled: number[] = [marks[0]];
  for (let k = 1; k < marks.length; k++) {
    const from = filled[filled.length - 1];
    const to = marks[k];
    const n = Math.ceil((to - from) / MAX_GAP);
    for (let s = 1; s < n; s++) filled.push(Math.round(from + ((to - from) * s) / n));
    filled.push(to);
  }

  // 너무 가까운 점은 합쳐요 (끝점은 남겨요)
  const cps: number[] = [];
  for (const i of filled) {
    if (cps.length && i - cps[cps.length - 1] < MIN_GAP) {
      if (i === last) cps[cps.length - 1] = i;
      continue;
    }
    cps.push(i);
  }
  if (cps.length === 1) cps.push(last);
  return { samples, cps };
}

// 한 획을 따라가는 상태
export class StrokeTracker {
  progress = 0;
  next = 1; // 다음에 지나야 할 점 번호 (0번은 시작점)

  constructor(private g: Guide) {}

  canStart(p: Pt) {
    return dist(p, this.g.samples[0]) <= R_START;
  }

  get done() {
    return this.next >= this.g.cps.length;
  }

  move(p: Pt): MoveResult {
    // 마지막 점까지 지난 뒤에도 손을 떼지 않고 계속 그으면(다음 획으로 이어 쓰기) 틀린 거예요
    if (this.done) {
      const { samples } = this.g;
      // 획 끝부분 근처에서 머무는 건 괜찮아요
      let near = Infinity;
      for (let j = Math.max(0, samples.length - 15); j < samples.length; j++) near = Math.min(near, dist(p, samples[j]));
      return near <= R_OFF ? "ok" : "off";
    }
    const { samples, cps } = this.g;
    const cap = cps[this.next];

    // 다음 점까지만 앞으로 나아갈 수 있어요
    const end = Math.min(cap, this.progress + 30);
    for (let j = end; j >= this.progress; j--) {
      if (dist(p, samples[j]) < R_OFF) {
        this.progress = j;
        break;
      }
    }

    if (this.progress >= cap - 3 && dist(p, samples[cap]) <= R_HIT) {
      this.progress = cap;
      this.next += 1;
      return "hit";
    }

    // 지금 구간 근처에 있는지
    const lo = Math.max(0, this.progress - 10);
    const hi = Math.min(samples.length - 1, cap + 4);
    let near = Infinity;
    for (let j = lo; j <= hi; j++) near = Math.min(near, dist(p, samples[j]));
    if (near <= R_OFF) return "ok";

    // 다음 점을 건너뛰고 뒤쪽 선 위에 있으면 꺾는 곳을 놓친 거예요
    for (let j = hi + 1; j < samples.length; j++) if (dist(p, samples[j]) <= R_OFF) return "skip";
    return "off";
  }
}
