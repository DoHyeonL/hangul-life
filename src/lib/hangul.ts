// 한글 음절을 자모로 나누고, 자모별 획 데이터를 음절 구조에 맞게 배치해요.
// 좌표계: 음절 한 칸 = 0~100 (x 오른쪽, y 아래)

export type Pt = { x: number; y: number };
export type Box = { x: number; y: number; w: number; h: number };
export type Stroke = {
  pts: Pt[];
  jamo: string; // 이 획이 속한 자모 (예: ㅎ)
  index: number; // 자모 안에서 몇 번째 획인지 (1부터)
  count: number; // 그 자모의 전체 획 수
};

const INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const MEDIALS = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const FINALS = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];

export function isSyllable(ch: string) {
  const c = ch.charCodeAt(0);
  return c >= 0xac00 && c <= 0xd7a3;
}

export function decompose(ch: string) {
  const code = ch.charCodeAt(0) - 0xac00;
  return {
    initial: INITIALS[Math.floor(code / 588)],
    medial: MEDIALS[Math.floor((code % 588) / 28)],
    final: FINALS[code % 28],
  };
}

// ---------- 기본 도형 ----------
const P = (x: number, y: number): Pt => ({ x, y });
const line = (...xy: number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < xy.length; i += 2) out.push(P(xy[i], xy[i + 1]));
  return out;
};
function quad(a: Pt, c: Pt, b: Pt, n = 18): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const m = 1 - t;
    out.push(P(m * m * a.x + 2 * m * t * c.x + t * t * b.x, m * m * a.y + 2 * m * t * c.y + t * t * b.y));
  }
  return out;
}
// 맨 위에서 시작해 시계 반대 방향(왼쪽으로 먼저)으로 돌아요
function ellipse(cx: number, cy: number, rx: number, ry: number, n = 48): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 - (i / n) * Math.PI * 2;
    out.push(P(cx + rx * Math.cos(a), cy + ry * Math.sin(a)));
  }
  return out;
}

const mapPt = (p: Pt, b: Box): Pt => P(b.x + p.x * b.w, b.y + p.y * b.h);
const mapStroke = (s: Pt[], b: Box) => s.map((p) => mapPt(p, b));
const sub = (b: Box, u0: number, v0: number, u1: number, v1: number): Box => ({
  x: b.x + u0 * b.w,
  y: b.y + v0 * b.h,
  w: (u1 - u0) * b.w,
  h: (v1 - v0) * b.h,
});
// 자모가 너무 납작하거나 길쭉해지지 않게 가로세로 비율을 제한해요
function fit(b: Box, minR: number, maxR: number): Box {
  const r = b.w / b.h;
  if (r > maxR) {
    const w = b.h * maxR;
    return { ...b, x: b.x + (b.w - w) / 2, w };
  }
  if (r < minR) {
    const h = b.w / minR;
    return { ...b, y: b.y + (b.h - h) / 2, h };
  }
  return b;
}

// ---------- 자음 (단위 상자 0~1 기준) ----------
type Variant = "plain" | "slant";

function consonantUnit(ch: string, v: Variant): Pt[][] {
  switch (ch) {
    case "ㄱ":
      return v === "slant"
        ? [[...line(0.06, 0.1, 0.84, 0.1), ...quad(P(0.84, 0.1), P(0.86, 0.66), P(0.12, 0.96)).slice(1)]]
        : [line(0.08, 0.1, 0.9, 0.1, 0.9, 0.95)];
    case "ㄴ":
      return [line(0.12, 0.05, 0.12, 0.9, 0.95, 0.9)];
    case "ㄷ":
      return [line(0.1, 0.08, 0.9, 0.08), line(0.12, 0.08, 0.12, 0.9, 0.95, 0.9)];
    case "ㄹ":
      return [
        line(0.1, 0.06, 0.88, 0.06, 0.88, 0.47),
        line(0.12, 0.47, 0.88, 0.47),
        line(0.12, 0.47, 0.12, 0.92, 0.95, 0.92),
      ];
    case "ㅁ":
      return [line(0.12, 0.08, 0.12, 0.92), line(0.12, 0.08, 0.88, 0.08, 0.88, 0.92), line(0.12, 0.92, 0.88, 0.92)];
    case "ㅂ":
      return [
        line(0.14, 0.04, 0.14, 0.94),
        line(0.86, 0.04, 0.86, 0.94),
        line(0.14, 0.48, 0.86, 0.48),
        line(0.14, 0.94, 0.86, 0.94),
      ];
    case "ㅅ":
      return [quad(P(0.52, 0.04), P(0.44, 0.62), P(0.04, 0.95)), quad(P(0.47, 0.46), P(0.66, 0.82), P(0.96, 0.95))];
    case "ㅇ":
      return [ellipse(0.5, 0.5, 0.42, 0.44)];
    case "ㅈ":
      return [
        [...line(0.1, 0.08, 0.84, 0.08), ...quad(P(0.84, 0.08), P(0.62, 0.62), P(0.05, 0.95)).slice(1)],
        quad(P(0.5, 0.5), P(0.7, 0.84), P(0.96, 0.95)),
      ];
    case "ㅊ": {
      const body = consonantUnit("ㅈ", v).map((s) => mapStroke(s, { x: 0, y: 0.24, w: 1, h: 0.76 }));
      return [line(0.5, 0.0, 0.5, 0.16), ...body];
    }
    case "ㅋ":
      return v === "slant"
        ? [...consonantUnit("ㄱ", v), line(0.08, 0.48, 0.72, 0.48)]
        : [...consonantUnit("ㄱ", v), line(0.08, 0.5, 0.86, 0.5)];
    case "ㅌ":
      return [line(0.1, 0.06, 0.9, 0.06), line(0.12, 0.48, 0.86, 0.48), line(0.12, 0.06, 0.12, 0.92, 0.95, 0.92)];
    case "ㅍ":
      return [
        line(0.06, 0.08, 0.94, 0.08),
        line(0.3, 0.08, 0.34, 0.9),
        line(0.7, 0.08, 0.66, 0.9),
        line(0.02, 0.92, 0.98, 0.92),
      ];
    case "ㅎ":
      return [line(0.5, 0.0, 0.5, 0.13), line(0.1, 0.25, 0.9, 0.25), ellipse(0.5, 0.65, 0.3, 0.31)];
  }
  throw new Error(`지원하지 않는 자음: ${ch}`);
}

const ASPECT: Record<string, [number, number]> = { "ㅇ": [0.8, 1.25], "ㅎ": [0.7, 1.15] };
const DOUBLE: Record<string, string> = { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" };
const CLUSTER: Record<string, [string, string]> = {
  "ㄳ": ["ㄱ", "ㅅ"], "ㄵ": ["ㄴ", "ㅈ"], "ㄶ": ["ㄴ", "ㅎ"], "ㄺ": ["ㄹ", "ㄱ"], "ㄻ": ["ㄹ", "ㅁ"],
  "ㄼ": ["ㄹ", "ㅂ"], "ㄽ": ["ㄹ", "ㅅ"], "ㄾ": ["ㄹ", "ㅌ"], "ㄿ": ["ㄹ", "ㅍ"], "ㅀ": ["ㄹ", "ㅎ"], "ㅄ": ["ㅂ", "ㅅ"],
};

function placeSingle(ch: string, box: Box, v: Variant): Pt[][] {
  const [lo, hi] = ASPECT[ch] ?? [0.45, 2.6];
  const b = fit(box, lo, hi);
  return consonantUnit(ch, v).map((s) => mapStroke(s, b));
}

function placeConsonant(ch: string, box: Box, v: Variant): Pt[][] {
  const pair = DOUBLE[ch] ? [DOUBLE[ch], DOUBLE[ch]] : CLUSTER[ch];
  if (pair) {
    return [
      ...placeSingle(pair[0], sub(box, 0, 0, 0.47, 1), v),
      ...placeSingle(pair[1], sub(box, 0.53, 0, 1, 1), v),
    ];
  }
  return placeSingle(ch, box, v);
}

// ---------- 모음 ----------
function vertParts(kind: string, b: Box): Pt[][] {
  const stem = (u: number) => mapStroke(line(u, 0, u, 1), b);
  const br = (u0: number, u1: number, v: number) => mapStroke(line(u0, v, u1, v), b);
  switch (kind) {
    case "ㅣ": return [stem(0.5)];
    case "ㅏ": return [stem(0.3), br(0.3, 0.92, 0.48)];
    case "ㅑ": return [stem(0.3), br(0.3, 0.92, 0.36), br(0.3, 0.92, 0.6)];
    case "ㅓ": return [br(0.08, 0.7, 0.48), stem(0.7)];
    case "ㅕ": return [br(0.08, 0.7, 0.36), br(0.08, 0.7, 0.6), stem(0.7)];
    case "ㅐ": return [stem(0.22), br(0.22, 0.78, 0.48), stem(0.78)];
    case "ㅒ": return [stem(0.22), br(0.22, 0.78, 0.38), br(0.22, 0.78, 0.58), stem(0.78)];
    case "ㅔ": return [br(0.02, 0.45, 0.48), stem(0.45), stem(0.92)];
    case "ㅖ": return [br(0.02, 0.45, 0.36), br(0.02, 0.45, 0.6), stem(0.45), stem(0.92)];
  }
  throw new Error(`세로 모음 아님: ${kind}`);
}

function horizParts(kind: string, b: Box): Pt[][] {
  const bar = (v: number) => mapStroke(line(0, v, 1, v), b);
  const drop = (u: number) => mapStroke(line(u, 0, u, 1), b);
  switch (kind) {
    case "ㅡ": return [bar(0.5)];
    case "ㅗ": return [drop(0.5), bar(1)];
    case "ㅛ": return [drop(0.34), drop(0.66), bar(1)];
    case "ㅜ": return [bar(0), drop(0.5)];
    case "ㅠ": return [bar(0), drop(0.34), drop(0.66)];
  }
  throw new Error(`가로 모음 아님: ${kind}`);
}

const VERTICAL = "ㅏㅐㅑㅒㅓㅔㅕㅖㅣ";
const WIDE = "ㅐㅒㅔㅖ";
const HORIZONTAL = "ㅗㅛㅜㅠㅡ";
const MIXED: Record<string, [string, string]> = {
  "ㅘ": ["ㅗ", "ㅏ"], "ㅙ": ["ㅗ", "ㅐ"], "ㅚ": ["ㅗ", "ㅣ"], "ㅝ": ["ㅜ", "ㅓ"],
  "ㅞ": ["ㅜ", "ㅔ"], "ㅟ": ["ㅜ", "ㅣ"], "ㅢ": ["ㅡ", "ㅣ"],
};

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

type Layout = { ini: Box; parts: Pt[][]; fin?: Box; variant: Variant };

function layout(initial: string, medial: string, hasFinal: boolean): Layout {
  const slantable = "ㄱㅋㄲ".includes(initial);

  if (VERTICAL.includes(medial)) {
    const wide = WIDE.includes(medial);
    const thin = medial === "ㅣ";
    if (!hasFinal) {
      const ini = wide ? box(8, 20, 40, 60) : box(10, 20, 45, 60);
      const vb = wide ? box(54, 7, 38, 86) : thin ? box(62, 7, 24, 86) : box(58, 7, 32, 86);
      return { ini, parts: vertParts(medial, vb), variant: slantable ? "slant" : "plain" };
    }
    const ini = wide ? box(10, 10, 38, 40) : box(12, 10, 42, 40);
    const vb = wide ? box(54, 4, 38, 56) : thin ? box(62, 4, 24, 56) : box(58, 4, 32, 56);
    return { ini, parts: vertParts(medial, vb), fin: box(18, 66, 64, 28), variant: slantable ? "slant" : "plain" };
  }

  if (HORIZONTAL.includes(medial)) {
    const down = medial === "ㅜ" || medial === "ㅠ";
    const flat = medial === "ㅡ";
    if (!hasFinal) {
      if (down) return { ini: box(24, 8, 52, 40), parts: horizParts(medial, box(10, 55, 80, 33)), variant: "plain" };
      if (flat) return { ini: box(24, 12, 52, 44), parts: horizParts(medial, box(8, 66, 84, 0)), variant: "plain" };
      return { ini: box(24, 10, 52, 40), parts: horizParts(medial, box(10, 54, 80, 18)), variant: "plain" };
    }
    if (down)
      return { ini: box(26, 5, 48, 27), parts: horizParts(medial, box(12, 38, 76, 16)), fin: box(20, 62, 60, 30), variant: "plain" };
    if (flat)
      return { ini: box(26, 6, 48, 30), parts: horizParts(medial, box(10, 45, 80, 0)), fin: box(20, 56, 60, 34), variant: "plain" };
    return { ini: box(26, 5, 48, 28), parts: horizParts(medial, box(12, 36, 76, 12)), fin: box(20, 58, 60, 32), variant: "plain" };
  }

  const [h, vv] = MIXED[medial];
  const wide = WIDE.includes(vv);
  const down = h === "ㅜ";
  const flat = h === "ㅡ";
  if (!hasFinal) {
    const hb = down ? box(8, 52, 56, 30) : flat ? box(8, 62, 56, 0) : box(8, 48, 56, 14);
    const vb = wide ? box(60, 6, 34, 88) : box(64, 6, 28, 88);
    return { ini: box(10, 10, 44, 34), parts: [...horizParts(h, hb), ...vertParts(vv, vb)], variant: "plain" };
  }
  const hb = down ? box(8, 34, 54, 16) : flat ? box(8, 40, 54, 0) : box(8, 31, 54, 9);
  const vb = wide ? box(60, 4, 34, 56) : box(64, 4, 26, 56);
  return {
    ini: box(12, 5, 40, 24),
    parts: [...horizParts(h, hb), ...vertParts(vv, vb)],
    fin: box(18, 66, 64, 28),
    variant: "plain",
  };
}

function label(strokes: Pt[][], jamo: string): Stroke[] {
  return strokes.map((pts, i) => ({ pts, jamo, index: i + 1, count: strokes.length }));
}

const cache = new Map<string, Stroke[]>();

export function syllableStrokes(ch: string): Stroke[] {
  const hit = cache.get(ch);
  if (hit) return hit;
  const { initial, medial, final } = decompose(ch);
  const L = layout(initial, medial, final !== "");
  const out = [
    ...label(placeConsonant(initial, L.ini, L.variant), initial),
    ...label(L.parts, medial),
    ...(L.fin ? label(placeConsonant(final, L.fin, "plain"), final) : []),
  ];
  cache.set(ch, out);
  return out;
}

// ---------- 판정용 도구 ----------
export function resample(pts: Pt[], spacing: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    let d = spacing - carry;
    while (d <= len) {
      const t = d / len;
      out.push(P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
      d += spacing;
    }
    carry = len - (d - spacing);
  }
  const last = pts[pts.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > spacing * 0.3) out.push(last);
  return out;
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
