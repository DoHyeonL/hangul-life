"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { soundSetting } from "@/lib/audio";

function useMuted() {
  return useSyncExternalStore(soundSetting.subscribe, soundSetting.get, soundSetting.getServer);
}

// 모든 페이지에서 같은 자리(오른쪽 위)에 떠 있는 효과음 켜기/끄기 버튼
export function SoundFab() {
  const muted = useMuted();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-6 z-[60]">
      <div className="mx-auto flex max-w-[820px] justify-end px-6 sm:px-10">
        <button
          type="button"
          onClick={() => soundSetting.set(!muted)}
          aria-label="효과음"
          aria-pressed={!muted}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/85 text-slate-600 shadow-md backdrop-blur transition hover:bg-slate-100"
        >
          {muted ? <VolumeX size={19} className="text-slate-400" /> : <Volume2 size={19} className="text-orange-600" />}
        </button>
      </div>
    </div>
  );
}

const mainCls =
  "btn-main inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-7 text-[17px] font-bold text-white shadow-lg transition active:scale-[0.98]";
const subCls =
  "inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-slate-100 px-6 text-[16px] font-bold text-slate-700 shadow transition hover:bg-slate-200 active:scale-[0.98]";

type Btn = { children: React.ReactNode; onClick: () => void; className?: string };

export function MainButton({ children, onClick, className = "" }: Btn) {
  return (
    <button type="button" onClick={onClick} className={`${mainCls} ${className}`}>
      {children}
    </button>
  );
}

export function SubButton({ children, onClick, className = "" }: Btn) {
  return (
    <button type="button" onClick={onClick} className={`${subCls} ${className}`}>
      {children}
    </button>
  );
}
