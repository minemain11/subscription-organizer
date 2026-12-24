// 숫자와 날짜를 화면에 보여줄 글자로 바꾼다.

import type { Currency, Cycle, PaymentStatus } from "./types";

// 13500 → "13,500원"
export function won(amount: number) {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

// 원은 "13,500원", 달러는 "US$110.00"
export function money(amount: number, currency: Currency) {
  if (currency === "KRW") return won(amount);
  return `US$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// "2026-11-18" → "2026년 11월 18일"
export function fullDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
}

// "2026-12-18" → "12월 18일 (금)"
export function shortDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = "일월화수목금토"[new Date(year, month - 1, day).getDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

// 0 → "오늘", 3 → "D-3"
export function dday(days: number) {
  return days === 0 ? "오늘" : `D-${days}`;
}

export const CYCLE_LABEL: Record<Cycle, string> = {
  monthly: "매달",
  yearly: "1년마다",
};

export const STATUS_LABEL: Record<PaymentStatus, string> = {
  paid: "결제 완료",
  refunded: "환불",
  failed: "결제 안 됨",
};
