// 파비콘: 홈 제목처럼 줄 공책 종이(파란 줄 + 빨간 여백선) 위에 남색 "한"(획순 엔진의 획 그대로) + 노란 형광펜
// 실행: npm run icon → src/app/icon.svg, src/app/apple-icon.png
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { syllableStrokes } from "../src/lib/hangul";

const NAVY = "#44546A";
const d = syllableStrokes("한")
  .map((s) => s.pts.map((p, i) => `${i ? "L" : "M"}${(p.x * 0.72 + 14).toFixed(1)} ${(p.y * 0.72 + 12).toFixed(1)}`).join(""))
  .join("");
const lines = [34, 54, 74].map((y) => `<line x1="0" y1="${y}" x2="100" y2="${y}" stroke="#93C5FD" stroke-opacity=".55" stroke-width="1.6"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="#fff"/>
${lines}
<line x1="15" y1="0" x2="15" y2="100" stroke="#F87171" stroke-opacity=".6" stroke-width="1.6"/>
<rect x="16" y="60" width="70" height="20" rx="4" fill="#FFC000" opacity=".55" transform="rotate(-4 50 70)"/>
<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<rect x=".8" y=".8" width="98.4" height="98.4" rx="21.5" fill="none" stroke="#CBD5E1" stroke-width="1.6"/>
</svg>`;
writeFileSync("src/app/icon.svg", svg);
// 아이폰·아이패드 홈 화면 아이콘은 iOS가 모서리를 깎아서, 둥근 모서리 없이 꽉 채워요
const apple = svg.replace('rx="22" fill="#fff"', 'fill="#fff"').replace(/<rect x="\.8"[^>]*\/>/, "");
await sharp(Buffer.from(apple)).resize(180).png().toFile("src/app/apple-icon.png");
console.log("ok");
