"use client";

import { useState } from "react";

// 실수로 지우지 않게 두 번 눌러야 실행되는 버튼
export default function ConfirmButton({
  text,
  confirmText,
  onConfirm,
}: {
  text: string;
  confirmText: string;
  onConfirm: () => void;
}) {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <button
      type="button"
      onClick={() => (isAsking ? onConfirm() : setIsAsking(true))}
      onBlur={() => setIsAsking(false)}
      className="min-h-11 text-left text-stop underline underline-offset-4"
    >
      {isAsking ? confirmText : text}
    </button>
  );
}
