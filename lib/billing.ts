// 금액과 결제일 계산 모음.
// 화면이나 데이터베이스를 건드리지 않는 순수한 계산이라서 billing.test.ts로 바로 확인할 수 있다.
// 날짜는 모두 "2026-12-18" 모양의 글자로 다룬다. 글자 순서가 곧 날짜 순서라서 < 로 비교해도 된다.

import type { Currency, Cycle, Subscription } from "./types";

// 달러 구독을 원으로 바꿀 때 쓰는 처음 값(2026년 12월 16일 마감 환율). 화면에서 바꿀 수 있다.
export const DEFAULT_USD_RATE = 1350;

const DAY = 24 * 60 * 60 * 1000;

function toDateText(year: number, month: number, day: number) {
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

// 오늘 날짜. toISOString()은 영국 시간이라 한국에서는 아침 9시 전까지 어제가 나와서 쓰지 않는다.
export function todayText(now = new Date()) {
  return toDateText(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// "2026-12-18"에서 18만 꺼낸다.
export function dayOf(date: string) {
  return Number(date.slice(8));
}

// 오늘부터 그날까지 며칠 남았는지. 오늘이면 0
export function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / DAY);
}

// 다음 결제일. 31일 결제인데 다음 달에 31일이 없으면 그달의 마지막 날로 맞춘다.
export function nextBillingDate(date: string, cycle: Cycle, billingDay: number) {
  let [year, month] = date.split("-").map(Number);

  if (cycle === "yearly") year += 1;
  else month += 1;

  if (month > 12) {
    year += 1;
    month = 1;
  }

  const lastDay = new Date(year, month, 0).getDate();
  return toDateText(year, month, Math.min(billingDay, lastDay));
}

// 이미 지나간 결제일을 모두 모으고, 앞으로 올 첫 결제일(next)을 찾는다.
// 오늘이 결제일이면 아직 지나지 않은 것으로 본다. 그래야 화면에 "오늘"이 보인다.
export function passedBillings(
  sub: Pick<Subscription, "next_billing_on" | "cycle" | "billing_day">,
  today: string,
) {
  const dates: string[] = [];
  let next = sub.next_billing_on;

  while (next < today) {
    dates.push(next);
    next = nextBillingDate(next, sub.cycle, sub.billing_day);
  }
  return { dates, next };
}

export function toWon(amount: number, currency: Currency, usdRate: number) {
  return currency === "USD" ? amount * usdRate : amount;
}

// 구독 하나가 1년 동안 쓰는 돈(원)
export function yearlyWon(
  sub: Pick<Subscription, "amount" | "currency" | "cycle">,
  usdRate: number,
) {
  const won = toWon(sub.amount, sub.currency, usdRate);
  return sub.cycle === "monthly" ? won * 12 : won;
}

// 구독 하나가 한 달 동안 쓰는 돈(원). 1년 결제는 12로 나눈다.
export function monthlyWon(
  sub: Pick<Subscription, "amount" | "currency" | "cycle">,
  usdRate: number,
) {
  return yearlyWon(sub, usdRate) / 12;
}

export function sum(numbers: number[]) {
  return numbers.reduce((total, number) => total + number, 0);
}

// 분야별 한 달 금액. 많이 쓰는 분야부터 나온다.
// keep은 계속 쓸 구독, candidate는 해지 후보의 금액이다.
export function categoryTotals(subs: Subscription[], usdRate: number) {
  const categories = [...new Set(subs.map((sub) => sub.category))];

  return categories
    .map((category) => {
      const inCategory = subs.filter((sub) => sub.category === category);
      const candidates = inCategory.filter((sub) => sub.is_candidate);
      const total = sum(inCategory.map((sub) => monthlyWon(sub, usdRate)));
      const candidate = sum(candidates.map((sub) => monthlyWon(sub, usdRate)));
      return { category, keep: total - candidate, candidate, total };
    })
    .sort((a, b) => b.total - a.total);
}
