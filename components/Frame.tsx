"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Logo from "./Logo";

// 모든 화면이 함께 쓰는 틀: 로고, 색인 탭, 정리함
export default function Frame({
  action,
  children,
}: {
  action: ReactNode;
  children: ReactNode;
}) {
  const inPayments = usePathname().startsWith("/payments");

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold">
          <Logo />
          구독 정리함
        </Link>
        {action}
      </header>

      <nav aria-label="메뉴" className="flex gap-2 px-5">
        <Tab href="/" isOpen={!inPayments}>
          구독
        </Tab>
        <Tab href="/payments" isOpen={inPayments}>
          결제 내역
        </Tab>
      </nav>

      <main className="rounded-2xl border-[1.5px] border-outline">
        {children}
      </main>
    </div>
  );
}

// 열린 탭은 정리함 테두리를 덮어서 정리함과 이어진 것처럼 보인다.
function Tab({
  href,
  isOpen,
  children,
}: {
  href: string;
  isOpen: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={isOpen ? "page" : undefined}
      className={`relative -mb-[1.5px] flex min-h-11 items-center rounded-t-xl border-[1.5px] border-outline px-5 font-medium ${
        isOpen ? "z-10 border-b-paper bg-paper" : "bg-wash text-soft hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}
