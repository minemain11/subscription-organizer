"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// 화면 위에 뜨는 창. 브라우저의 <dialog>를 써서 Esc로 닫기와 초점 가두기가 저절로 된다.
export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // 창이 사라지기 직전에 닫아야, 창을 열 때 눌렀던 버튼으로 초점이 돌아간다.
    return () => dialog?.close();
  }, []);

  // 개발 모드에서는 React가 화면을 두 번 그려 보느라 창이 닫혔다가 바로 다시 열린다.
  // 그때는 창이 열려 있으므로, 정말 닫혔을 때만 알린다.
  const handleClose = () => {
    if (!ref.current?.open) onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      aria-label={title}
      className="m-auto max-h-[90dvh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border-[1.5px] border-outline bg-paper p-6 text-ink backdrop:bg-black/45"
    >
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
