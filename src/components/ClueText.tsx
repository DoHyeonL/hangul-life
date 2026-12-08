"use client";

// 설명 글: 낱말(어절)이 하나씩 차례로 떠올라서 읽는 맛이 나요
export function ClueText({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(" ");
  return (
    <p className={`clue-text ${className}`}>
      {parts.map((w, i) => (
        <span key={i} className="clue-word" style={{ animationDelay: `${120 + i * 70}ms` }}>
          {w}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
