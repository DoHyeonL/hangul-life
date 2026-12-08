// 채점 규칙 점검: 120개 낱말을 정확히 따라 쓰면 모두 통과하고, 잘못 쓰면 걸리는지 확인해요
import { CATEGORIES } from "../src/data/words.ts";
import { syllableStrokes, resample, type Pt } from "../src/lib/hangul.ts";
import { buildGuide, StrokeTracker } from "../src/lib/grading.ts";

function run(tr: StrokeTracker, pts: Pt[]) {
  if (!tr.canStart(pts[0])) return "failStart";
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 1.5);
    for (let k = 1; k <= n; k++) {
      const r = tr.move({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
      if (r === "off" || r === "skip") return r;
    }
  }
  return tr.done ? "ok" : "short";
}

const fails: string[] = [];
let strokes = 0, noisyFail = 0, maxDots = 0;
const chars = new Set(CATEGORIES.flatMap((c) => c.words.flatMap((w) => Array.from(w.ko))));
for (const ch of chars) {
  const ss = syllableStrokes(ch);
  const dots = ss.reduce((n, s) => n + buildGuide(s).cps.length, 0);
  maxDots = Math.max(maxDots, dots);
  ss.forEach((s, i) => {
    strokes++;
    const g = buildGuide(s);
    const r = run(new StrokeTracker(g), resample(s.pts, 2));
    if (r !== "ok") fails.push(`${ch}#${i + 1}:${r}`);
    // 손떨림 (±3) 을 넣어도 통과해야 해요
    const jit = resample(s.pts, 2).map((p, k) => ({ x: p.x + Math.sin(k * 1.7) * 3, y: p.y + Math.cos(k * 2.3) * 3 }));
    jit[0] = s.pts[0];
    if (run(new StrokeTracker(g), jit) !== "ok") noisyFail++;
  });
}
console.log(`음절 ${chars.size}개, 획 ${strokes}개, 음절당 최대 점 ${maxDots}개`);
console.log("정확히 따라 쓰기 실패:", fails.length ? fails.join(" ") : "없음");
console.log("손떨림 ±3 실패:", noisyFail);

// 잘못 쓰는 경우
const g = buildGuide(syllableStrokes("가")[0]); // ㄱ: → 그리고 ↙
const s = syllableStrokes("가")[0].pts;
const first = s[0], corner = s[1], last = s[s.length - 1];
const mid = { x: (first.x + corner.x) / 2, y: (first.y + corner.y) / 2 };
console.log("ㄱ 꺾는 곳 질러가기:", run(new StrokeTracker(g), [first, mid, last]));
console.log("ㄱ 시작점 밖에서 시작:", run(new StrokeTracker(g), [{ x: first.x - 12, y: first.y }, corner]));
console.log("ㄱ 반대로 쓰기:", run(new StrokeTracker(g), [last, corner, first]));
console.log("ㄱ 중간에 멈추기:", run(new StrokeTracker(g), [first, corner]));
console.log("ㄱ 선 밖으로 크게 벗어나기:", run(new StrokeTracker(g), [first, { x: mid.x, y: mid.y + 15 }, corner, last]));
console.log("ㄱ 꺾는 곳을 4만큼 지나쳤다 돌아오기:", run(new StrokeTracker(g), [first, { x: corner.x + 4, y: corner.y }, ...s.slice(1)]));
console.log("ㄱ 꺾는 곳 질러서 곡선 따라가기:", run(new StrokeTracker(g), [first, { x: corner.x - 8, y: corner.y + 8 }, ...s.slice(4)]));
const o = buildGuide(syllableStrokes("아")[0]);
const op = resample(syllableStrokes("아")[0].pts, 2);
console.log("ㅇ 반만 돌기:", run(new StrokeTracker(o), op.slice(0, Math.floor(op.length / 2))));

// 획을 다 쓰고 손을 떼지 않은 채 다음 획 쪽으로 이어 그리기 → 틀려야 해요
{
  const strokes = syllableStrokes("라");
  const g0 = buildGuide(strokes[0]);
  const g1 = buildGuide(strokes[1]);
  const t = new StrokeTracker(g0);
  let r = "ok";
  for (const p of g0.samples.slice(1)) t.move(p);
  const end = g0.samples[g0.samples.length - 1];
  const target = g1.samples[0]; // 2획을 거꾸로 (오른쪽 → 왼쪽)
  for (let k = 1; k <= 30 && r === "ok"; k++) r = t.move({ x: end.x + ((target.x - end.x) * k) / 30, y: end.y + ((target.y - end.y) * k) / 30 });
  console.log("ㄹ 1획 끝에서 손 안 떼고 다음 획으로 이어 쓰기:", r);
}
