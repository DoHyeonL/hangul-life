// 파비콘: 주황 둥근 네모 위에 흰 획으로 쓴 "한" (획순 엔진의 획 그대로) + 시작점 점
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { syllableStrokes } from "../src/lib/hangul";

const strokes = syllableStrokes("한");
const d = strokes.map((s) => s.pts.map((p, i) => `${i ? "L" : "M"}${(p.x * 0.8 + 10).toFixed(1)} ${(p.y * 0.8 + 10).toFixed(1)}`).join("")).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs>
<rect width="100" height="100" rx="24" fill="url(#g)"/>
<path d="${d}" fill="none" stroke="#9a3412" stroke-opacity=".35" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2.2)"/>
<path d="${d}" fill="none" stroke="#fff" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
writeFileSync("src/app/icon.svg", svg);
await sharp(Buffer.from(svg)).resize(180).png().toFile("src/app/apple-icon.png");
await sharp(Buffer.from(svg)).resize(48).png().toFile("../hangul-life-icon-preview.png");
console.log("ok");
