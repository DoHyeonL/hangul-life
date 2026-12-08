"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import Link from "next/link";
import { AlarmClock, ChevronLeft, ListOrdered, Pause, RotateCcw, SkipForward } from "lucide-react";
import { getCategory, levelOf, type Word } from "@/data/words";
import { sfx } from "@/lib/audio";
import {
  TraceBoard,
  type InkStroke,
  type TraceHandle,
} from "./TraceBoard";
import { WriteResult } from "./WriteResult";
import { ClueText } from "./ClueText";
import { MainButton, SubButton } from "./ui";

const GAME_SECONDS = 300;
const STROKE_POINTS = 10;
const WORD_BONUS = 20;
const PERFECT_BONUS = 30;
// 같은 낱말에서 이만큼 틀리면 건너뛰기 버튼이 나타나요
const SKIP_AFTER = 3;
// 원본 HTML 잉크색과 굵기 (700px 기준 14~36px → 0~100 기준)
const INKS = [
  { c: "#1e293b", name: "검정색" },
  { c: "#2563eb", name: "파란색" },
  { c: "#059669", name: "초록색" },
  { c: "#e11d48", name: "빨간색" },
  { c: "#9333ea", name: "보라색" },
];

// 쉬운 낱말부터 나오고, 같은 난이도 안에서는 무작위로 섞어요
// 점수에 따라 단계가 올라가요. 단계마다 그 난이도 낱말이 나와요
const STAGE2 = 400;
const STAGE3 = 1000;
const stageOf = (score: number): 1 | 2 | 3 =>
  score >= STAGE3 ? 3 : score >= STAGE2 ? 2 : 1;

// 아직 안 나온 낱말 중에서 골라요. 목록을 한 바퀴 다 돌기 전에는 같은 낱말이 다시 안 나와요
// 가장 어려운 단계부터는 어려운 낱말만 계속 돌려요
function pickWord(words: Word[], stage: number, used: Set<string>): Word {
  const take = (pool: Word[]) => {
    const w = pool[Math.floor(Math.random() * pool.length)];
    used.add(w.ko);
    return w;
  };
  if (stage === 3) {
    const hard = words.filter((w) => levelOf(w) === 3);
    let pool = hard.filter((w) => !used.has(w.ko));
    if (!pool.length) {
      for (const w of hard) used.delete(w.ko);
      pool = hard;
    }
    if (pool.length) return take(pool);
  }
  const order = [
    stage,
    ...[1, 2, 3].filter((l) => l < stage).reverse(),
    ...[1, 2, 3].filter((l) => l > stage),
  ];
  for (const lv of order) {
    const pool = words.filter((w) => levelOf(w) === lv && !used.has(w.ko));
    if (pool.length) return take(pool);
  }
  // 낱말을 한 바퀴 다 쓴 뒤에만 처음부터 다시 섞어요
  used.clear();
  return pickWord(words, stage, used);
}

type Done = { word: Word; mistakes: number; ink: InkStroke[][] };

export function WriteGame({ id }: { id: string }) {
  const cat = getCategory(id)!;
  // 이번 판에 나온 낱말 (같은 Set을 계속 써요)
  const [used] = useState(() => new Set<string>());
  const [word, setWord] = useState<Word>(() => pickWord(cat.words, 1, used));
  const [qi, setQi] = useState(0);
  const [syl, setSyl] = useState(0);
  const [left, setLeft] = useState(GAME_SECONDS);
  const [ended, setEnded] = useState<null | { full: boolean }>(null);
  const [paused, setPaused] = useState(false);
  const [numbers, setNumbers] = useState(true);
  const [score, setScore] = useState(0);
  const [strokesOk, setStrokesOk] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wordMistakes, setWordMistakes] = useState(0);
  const [done, setDone] = useState<Done[]>([]);
  const [skipped, setSkipped] = useState<Word[]>([]);
  const [celebrate, setCelebrate] = useState<null | {
    gained: number;
    perfect: boolean;
  }>(null);
  const [pop, setPop] = useState<{ key: number; text: string } | null>(null);
  const [ink, setInk] = useState(INKS[0].c);
  const [inkWidth, setInkWidth] = useState(24 / 7);
  const boardRefs = useRef<(TraceHandle | null)[]>([]);
  const wordInk = useRef<InkStroke[][]>([]);

  const chars = useMemo(() => Array.from(word.ko), [word]);

  // 남은 시간 (화면을 떠나면 멈춰요)
  useEffect(() => {
    if (ended || paused) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      setLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [ended, paused]);

  useEffect(() => {
    if (left === 0 && !ended) {
      // 시간이 끝나면 결과를 보여줘요
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEnded({ full: true });
    }
  }, [left, ended]);

  useEffect(() => {
    if (!ended) return;
    sfx.done();
    confetti({ particleCount: 110, spread: 70, origin: { y: 0.6 } });
  }, [ended]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [qi]);

  const gain = useCallback((n: number) => {
    setScore((s) => s + n);
    setPop({ key: performance.now(), text: `+${n}` });
  }, []);

  const onStroke = useCallback(() => {
    setStrokesOk((n) => n + 1);
    gain(STROKE_POINTS);
  }, [gain]);

  const onMistake = useCallback(() => {
    setMistakes((n) => n + 1);
    setWordMistakes((n) => n + 1);
  }, []);

  const nextWord = useCallback(() => {
    wordInk.current = [];
    setCelebrate(null);
    setSyl(0);
    setWordMistakes(0);
    setWord(pickWord(cat.words, stageOf(score), used));
    setQi((n) => n + 1);
  }, [score, cat.words, used]);

  const onSyllableDone = useCallback(() => {
    wordInk.current[syl] = [...(boardRefs.current[syl]?.ink() ?? [])];
    if (syl + 1 < chars.length) {
      setSyl(syl + 1);
      return;
    }
    const perfect = wordMistakes === 0;
    const gained = WORD_BONUS + (perfect ? PERFECT_BONUS : 0);
    gain(gained);
    const ink = wordInk.current;
    wordInk.current = [];
    setDone((d) => [...d, { word, mistakes: wordMistakes, ink }]);
    setCelebrate({ gained, perfect });
    sfx.done();
    confetti({
      particleCount: 45,
      angle: 60,
      spread: 70,
      startVelocity: 55,
      origin: { x: 0, y: 0.65 },
    });
    confetti({
      particleCount: 45,
      angle: 120,
      spread: 70,
      startVelocity: 55,
      origin: { x: 1, y: 0.65 },
    });
    confetti({
      particleCount: 50,
      spread: 130,
      startVelocity: 40,
      origin: { y: 0.55 },
    });
  }, [syl, chars.length, wordMistakes, gain, word]);

  // 칭찬은 잠깐 보여주고 다음 낱말로 넘어가요
  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(nextWord, 1500);
    return () => clearTimeout(id);
  }, [celebrate, nextWord]);

  const restart = () => {
    used.clear();
    setWord(pickWord(cat.words, 1, used));
    setQi(0);
    setSyl(0);
    setLeft(GAME_SECONDS);
    setEnded(null);
    setPaused(false);
    setScore(0);
    setStrokesOk(0);
    setMistakes(0);
    setWordMistakes(0);
    setDone([]);
    setSkipped([]);
    setCelebrate(null);
  };

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");

  if (ended) {
    const total = strokesOk + mistakes;
    const acc = total ? Math.round((strokesOk / total) * 100) : 0;
    return (
      <WriteResult
        id={id}
        title={ended.full ? `5분 동안 낱말 ${done.length}개를 썼어요` : `낱말 ${done.length}개를 썼어요`}
        score={score}
        acc={acc}
        done={done}
        skipped={skipped}
        onAgain={restart}
      />
    );
  }

  const hurry = left <= 10;

  return (
    <main className="write-paper relative min-h-dvh overflow-hidden [--box-h:clamp(280px,37dvh,440px)]">
      <div className="relative mx-auto flex min-h-dvh max-w-[820px] flex-col px-6 pb-8 pt-6 sm:px-10">
        {/* 위쪽 줄: 돌아가기 · 점수 · 남은 시간 */}
        <div className="flex items-center gap-3 pr-[68px]">
          <Link
            href={`/topics/${id}`}
            aria-label="게임 선택으로 돌아가기"
            className="html-round"
          >
            <ChevronLeft size={30} strokeWidth={2.8} />
          </Link>
          <button
            type="button"
            aria-label="잠시 멈추기"
            onClick={() => setPaused(true)}
            className="html-round"
          >
            <Pause size={22} fill="currentColor" strokeWidth={0} />
          </button>
          <div className="relative ml-auto">
            <span className="pill-box text-slate-700">
              <span className="text-[17px] font-bold text-slate-500">점수</span>
              <span className="font-jua text-[28px] tabular-nums">{score}</span>
            </span>
            {pop && (
              <span
                key={pop.key}
                className="score-pop absolute -top-6 right-3 font-jua text-[22px] text-emerald-600"
              >
                {pop.text}
              </span>
            )}
          </div>
          <span
            className={`pill-box ${hurry ? "pill-hurry" : ""}`}
            role="timer"
            aria-label={`남은 시간 ${mm}분 ${ss}초`}
          >
            <AlarmClock
              size={28}
              strokeWidth={2.4}
              className={`alarm ${hurry ? "alarm-hurry" : ""}`}
            />
            <span className="font-jua text-[30px] tabular-nums">
              {mm}:<span className={hurry ? "text-rose-500" : ""}>{ss}</span>
            </span>
          </span>
        </div>

        {/* 가운데: 설명 상자와 쓰기 상자를 화면 세로 가운데에 */}
        <div className="flex flex-1 flex-col justify-center py-6">
          {/* 낱말 설명: 쓰기 칸 높이의 절반 */}
          <section
            key={`${qi}-${word.ko}`}
            className="clue-card fade-in flex h-[calc(var(--box-h)/2)] items-center justify-center px-14 text-center"
          >
            <span aria-hidden className="clue-quote">
              “
            </span>
            <ClueText
              text={word.desc}
              className="text-[clamp(24px,3.6vw,32px)]"
            />
          </section>

          {/* 쓰기 칸: 낱말 전체를 한 줄에 */}
          <section className="html-card relative mt-5 flex h-[var(--box-h)] items-center justify-center gap-2 overflow-hidden p-3">
            {chars.map((c, i) => (
              <div
                key={`${qi}-${i}`}
                className={`aspect-square overflow-hidden rounded-2xl border-2 transition-colors ${i === syl && !celebrate ? "border-orange-300" : "border-amber-100"}`}
                style={{
                  width: `min(calc((100% - ${(chars.length - 1) * 8}px) / ${chars.length}), calc(var(--box-h) - 24px))`,
                }}
              >
                <TraceBoard
                  ref={(h) => {
                    boardRefs.current[i] = h;
                  }}
                  char={c}
                  active={i === syl && !celebrate}
                  numbers={numbers}
                  ink={ink}
                  inkWidth={inkWidth}
                  onDone={onSyllableDone}
                  onStroke={onStroke}
                  onMistake={onMistake}
                />
              </div>
            ))}
            {celebrate && (
              <div className="pop-in absolute inset-0 flex flex-col items-center justify-center bg-white/85 text-center backdrop-blur-[2px]">
                <p className="font-jua text-[40px] text-orange-600">
                  참 잘했어요!
                </p>
                <p className="mt-1 text-[20px] font-bold text-emerald-600">
                  +{celebrate.gained}점
                  {celebrate.perfect && " · 실수 없이 썼어요"}
                </p>
              </div>
            )}
          </section>

          {/* 다시 쓰기 · 건너뛰기: 쓰기 상자 오른쪽 아래 */}
          {/* 원본 HTML 하단 도구 막대 그대로: 잉크색 · 굵기 · 다시 쓰기 · 건너뛰기 */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-white/90 p-3 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="mr-1 text-sm font-bold text-slate-500">
                잉크색:
              </span>
              {INKS.map(({ c, name }) => (
                <button
                  key={c}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={ink === c}
                  onClick={() => setInk(c)}
                  className={`h-8 w-8 rounded-full border-2 border-white shadow transition ${ink === c ? "ring-2" : "ring-0 hover:scale-105"}`}
                  style={{ background: c, ["--tw-ring-color" as string]: c }}
                />
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-500">굵기:</span>
              <input
                type="range"
                min={14}
                max={36}
                value={Math.round(inkWidth * 7)}
                onChange={(e) => setInkWidth(Number(e.target.value) / 7)}
                className="w-28 cursor-pointer accent-orange-500"
              />
            </label>
            <div className="flex items-center gap-2">
              {/* 원본 HTML의 번호 켜기/끄기 */}
              <button
                type="button"
                title="점 번호 켜기/끄기"
                aria-pressed={numbers}
                onClick={() => setNumbers((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border border-amber-300 px-4 py-2 text-sm font-bold text-amber-800 shadow-sm transition hover:bg-amber-100 active:scale-95 ${numbers ? "bg-amber-50" : "bg-amber-100"}`}
              >
                <ListOrdered size={16} strokeWidth={2.6} />
                {numbers ? "번호 켜짐" : "점만 보기"}
              </button>
              <button
                type="button"
                onClick={() => boardRefs.current[syl]?.redo()}
                className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95"
              >
                <RotateCcw size={15} strokeWidth={2.6} />
                다시 쓰기
              </button>
              {wordMistakes >= SKIP_AFTER && !celebrate && (
                <button
                  type="button"
                  onClick={() => {
                    setSkipped((s) => [...s, word]);
                    nextWord();
                  }}
                  className="fade-in flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95"
                >
                  건너뛰기
                  <SkipForward size={15} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 일시정지: 슈팅 게임과 같은 창 */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/60 px-4 backdrop-blur-sm">
          <div className="pop-in w-full max-w-[460px] rounded-3xl border-4 border-amber-200 bg-white px-7 py-9 text-center shadow-xl">
            <h2 className="font-jua text-[32px] text-slate-800">잠시 멈췄어요</h2>
            <MainButton onClick={() => setPaused(false)} className="mt-7 w-full">
              계속하기
            </MainButton>
            <SubButton
              onClick={() => {
                setPaused(false);
                setEnded({ full: false });
              }}
              className="mt-2 w-full"
            >
              그만하기
            </SubButton>
          </div>
        </div>
      )}
    </main>
  );
}
