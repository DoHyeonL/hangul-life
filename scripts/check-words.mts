// 낱말 데이터 검사: 단계별 개수, 설명 안에 자기 낱말이나 같은 카테고리 다른 낱말이 들어갔는지
import { CATEGORIES, levelOf } from "../src/data/words.ts";
let bad = 0;
for (const c of CATEGORIES) {
  const n = [0, 0, 0, 0];
  for (const w of c.words) n[levelOf(w)]++;
  const issues: string[] = [];
  for (const w of c.words) for (const o of c.words) if (w.desc.includes(o.ko) && o.ko.length > 1) issues.push(`${w.ko}<-${o.ko}`);
  bad += issues.length;
  console.log(`${c.id}: ${c.words.length}개 (1단계 ${n[1]} / 2단계 ${n[2]} / 3단계 ${n[3]})${issues.length ? "  설명 겹침: " + issues.join(" ") : ""}`);
}
console.log(bad ? `겹침 ${bad}건` : "겹침 없음");
