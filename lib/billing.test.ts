// 계산이 맞는지 확인하는 테스트. 터미널에서 npm test 로 실행한다.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoryTotals,
  daysUntil,
  monthlyWon,
  nextBillingDate,
  passedBillings,
  todayText,
  yearlyWon,
} from "./billing.ts";
import type { Subscription } from "./types";

const base: Subscription = {
  id: "1",
  name: "테스트",
  category: "영상",
  amount: 12000,
  currency: "KRW",
  cycle: "monthly",
  billing_day: 18,
  next_billing_on: "2026-12-18",
  is_candidate: false,
  canceled_on: null,
};

test("매달 결제는 다음 달 같은 날이다", () => {
  assert.equal(nextBillingDate("2026-11-18", "monthly", 18), "2026-12-18");
});

test("12월 다음은 내년 1월이다", () => {
  assert.equal(nextBillingDate("2026-12-18", "monthly", 18), "2027-01-18");
});

test("31일 결제는 31일이 없는 달에 마지막 날이 되고, 다음 달에 31일로 돌아온다", () => {
  assert.equal(nextBillingDate("2027-01-31", "monthly", 31), "2027-02-28");
  assert.equal(nextBillingDate("2027-02-28", "monthly", 31), "2027-03-31");
  assert.equal(nextBillingDate("2027-03-31", "monthly", 31), "2027-04-30");
});

test("윤년에는 2월 29일까지 있다", () => {
  assert.equal(nextBillingDate("2028-01-31", "monthly", 31), "2028-02-29");
});

test("1년 결제는 내년 같은 날이고, 2월 29일은 평년에 28일이 된다", () => {
  assert.equal(nextBillingDate("2026-03-02", "yearly", 2), "2027-03-02");
  assert.equal(nextBillingDate("2028-02-29", "yearly", 29), "2029-02-28");
  assert.equal(nextBillingDate("2031-02-28", "yearly", 29), "2032-02-29");
});

test("남은 날을 센다. 오늘이면 0이고 해가 바뀌어도 맞다", () => {
  assert.equal(daysUntil("2026-12-17", "2026-12-17"), 0);
  assert.equal(daysUntil("2026-12-18", "2026-12-17"), 1);
  assert.equal(daysUntil("2027-01-01", "2026-12-17"), 15);
});

test("오늘 날짜는 한국 시간 아침에도 어제로 나오지 않는다", () => {
  assert.equal(todayText(new Date(2026, 11, 17, 0, 5)), "2026-12-17");
});

test("지나간 결제일을 모으고 다음 결제일을 찾는다", () => {
  const sub = { ...base, next_billing_on: "2026-09-18" };
  assert.deepEqual(passedBillings(sub, "2026-12-17"), {
    dates: ["2026-09-18", "2026-10-18", "2026-11-18"],
    next: "2026-12-18",
  });
});

test("오늘이 결제일이면 아직 지나간 결제로 세지 않는다", () => {
  assert.deepEqual(passedBillings(base, "2026-12-18"), {
    dates: [],
    next: "2026-12-18",
  });
});

test("1년 결제는 12로 나눠 한 달 금액을 구한다", () => {
  const sub = { ...base, amount: 120000, cycle: "yearly" as const };
  assert.equal(monthlyWon(sub, 1350), 10000);
  assert.equal(yearlyWon(sub, 1350), 120000);
});

test("달러 구독은 환율을 곱해 원으로 바꾼다", () => {
  const sub = { ...base, amount: 110, currency: "USD" as const };
  assert.equal(monthlyWon(sub, 1350), 148500);
});

test("분야별로 더하고, 많이 쓰는 분야부터 보여준다", () => {
  const subs: Subscription[] = [
    { ...base, category: "음악", amount: 10000 },
    { ...base, category: "영상", amount: 9000 },
    { ...base, category: "영상", amount: 5000, is_candidate: true },
  ];
  assert.deepEqual(categoryTotals(subs, 1350), [
    { category: "영상", keep: 9000, candidate: 5000, total: 14000 },
    { category: "음악", keep: 10000, candidate: 0, total: 10000 },
  ]);
});
