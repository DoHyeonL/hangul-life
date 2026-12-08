import { decompose, isSyllable } from "@/lib/hangul";
import { WORD_LIST } from "./word-list";

export type Word = {
  ko: string;
  // 낱말을 직접 말하지 않고 설명하는 문장 (설명 상자에 나와요)
  desc: string;
};

export type Category = { id: string; words: Word[] };

// 한 카테고리 안에서 같은 낱말은 한 번만
export const CATEGORIES: Category[] = Object.entries(WORD_LIST).map(([id, list]) => {
  const seen = new Set<string>();
  const words = list.filter(([ko]) => !seen.has(ko) && !!seen.add(ko)).map(([ko, desc]) => ({ ko, desc }));
  return { id, words };
});

export function getCategory(id: string) {
  return CATEGORIES.find((c) => c.id === id);
}

const DOUBLE = new Set(["ㄲ", "ㄸ", "ㅃ", "ㅆ", "ㅉ"]);
const CLUSTER = new Set(["ㄳ", "ㄵ", "ㄶ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅄ"]);
const HARD_VOWEL = new Set(["ㅘ", "ㅙ", "ㅚ", "ㅝ", "ㅞ", "ㅟ", "ㅢ"]);
const EASY2_VOWEL = new Set(["ㅐ", "ㅒ", "ㅔ", "ㅖ"]);

// 쓰기 난이도
// 1단계: 받침 없고 쉬운 모음 / 2단계: 받침 하나, ㅐ·ㅔ 계열 / 3단계: 쌍자음, 겹받침, ㅘ·ㅝ·ㅚ·ㅟ·ㅢ 같은 겹모음
export function levelOf(word: Word): 1 | 2 | 3 {
  let level: 1 | 2 | 3 = 1;
  for (const ch of word.ko) {
    if (!isSyllable(ch)) continue;
    const d = decompose(ch);
    if (DOUBLE.has(d.initial) || (d.final && (CLUSTER.has(d.final) || DOUBLE.has(d.final))) || HARD_VOWEL.has(d.medial)) return 3;
    if (d.final || EASY2_VOWEL.has(d.medial)) level = 2;
  }
  return level;
}
