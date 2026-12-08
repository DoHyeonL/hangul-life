"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { sfx } from "@/lib/audio";
import { WriteGame } from "./WriteGame";
import { WordShooter } from "./WordShooter";
export type Mode = "write" | "shoot";

// 게임은 낱말을 무작위로 고르니까, 서버에서 미리 그리지 않고 브라우저에서만 그려요
// (서버와 브라우저가 서로 다른 낱말을 골라 화면이 바뀌는 문제를 막아요)
const noop = () => () => {};
const useIsClient = () => useSyncExternalStore(noop, () => true, () => false);

export function TopicPlay({ mode, id }: { mode: Mode; id: string }) {
  const router = useRouter();
  const exit = () => router.push(`/topics/${id}`);
  // Next가 떠난 화면을 숨겨 두었다가 다시 보여줄 때(뒤로 갔다 다시 들어올 때) 새 게임으로 시작해요
  const [round, setRound] = useState(0);
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) setRound((r) => r + 1);
    shown.current = true;
    sfx.unlock();
    sfx.resetMelody();
    window.scrollTo(0, 0);
  }, []);

  const client = useIsClient();
  if (!client) return <main className="write-paper min-h-dvh" />;
  if (mode === "write") return <WriteGame key={round} id={id} />;
  return (
    <main className="write-paper relative min-h-dvh px-6 py-6 sm:px-10">
      <div className="relative mx-auto max-w-[740px]">
        <WordShooter key={round} id={id} onExit={exit} />
      </div>
    </main>
  );
}
