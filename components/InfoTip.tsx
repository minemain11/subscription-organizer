"use client";

import { useState } from "react";

// 금액 옆의 동그란 i. 마우스를 올리거나 손가락으로 누르면 설명이 뜬다.
export default function InfoTip({ text }: { text: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <span className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={text}
        onClick={() => setIsOpen(!isOpen)}
        onBlur={() => setIsOpen(false)}
        // 손가락으로 눌러도 "들어왔다 나갔다"는 신호가 와서, 진짜 마우스일 때만 따른다.
        onPointerEnter={(event) =>
          event.pointerType === "mouse" && setIsOpen(true)
        }
        onPointerLeave={(event) =>
          event.pointerType === "mouse" && setIsOpen(false)
        }
        className="-m-2 p-2 text-soft hover:text-ink"
      >
        <svg
          viewBox="0 0 16 16"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="6.75" />
          <path d="M8 7.3v3.9M8 4.7v.1" />
        </svg>
      </button>
      {isOpen && (
        <span className="absolute -right-3 bottom-full z-20 mb-2 w-max max-w-[min(18rem,55vw)] rounded-lg bg-ink px-3 py-2 text-left text-sm whitespace-pre-line text-paper">
          {text}
        </span>
      )}
    </span>
  );
}
