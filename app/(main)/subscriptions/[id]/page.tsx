"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import CancelSection from "@/components/CancelSection";
import ErrorNote, { messageOf } from "@/components/ErrorNote";
import PaymentForm from "@/components/PaymentForm";
import { PaymentRow, PaymentTable } from "@/components/PaymentTable";
import SubscriptionForm from "@/components/SubscriptionForm";
import { DEFAULT_USD_RATE, daysUntil, sum, todayText, toWon } from "@/lib/billing";
import { loadPayments, loadSubscriptions, loadUsdRate } from "@/lib/db";
import { CYCLE_LABEL, dday, fullDate, money, shortDate, won } from "@/lib/format";
import type { Payment, Subscription } from "@/lib/types";
import { useLoad } from "@/lib/use-load";

const FIRST_ROWS = 12;

// 구독 하나의 화면: 다음 결제일, 결제 내역, 해지
export default function SubscriptionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [sub, setSub] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [usdRate, setUsdRate] = useState(DEFAULT_USD_RATE);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");

  // 어떤 창이 열려 있는지. 결제 내역을 고칠 때는 그 내역을 담아 둔다.
  const [open, setOpen] = useState<"sub" | "newPayment" | Payment | null>(null);

  const load = useCallback(async () => {
    try {
      // 구독을 먼저 불러와야 지난 결제일의 내역이 채워진다.
      const subs = await loadSubscriptions();
      const sub = subs.find((sub) => sub.id === id);
      if (!sub) throw new Error("이 구독을 찾지 못했어요. 이미 지웠을 수 있어요.");

      const [payments, rate] = await Promise.all([
        loadPayments(id),
        loadUsdRate(),
      ]);
      setSub(sub);
      setPayments(payments);
      setUsdRate(rate);
      setError("");
    } catch (error) {
      setError(messageOf(error));
    }
  }, [id]);
  useLoad(load);

  const closeAndReload = () => {
    setOpen(null);
    load();
  };

  const paid = payments.filter((item) => item.status === "paid");
  const paidTotal = sum(
    paid.map((item) => toWon(item.amount, item.currency, usdRate)),
  );
  const hasUsd = paid.some((item) => item.currency === "USD");
  const days = sub ? daysUntil(sub.next_billing_on, todayText()) : 0;

  return (
    <>
      <div className="px-5 pt-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 text-soft hover:text-ink">
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
            <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          구독 목록
        </Link>
      </div>

      {error && (
        <div className="page-error">
          <ErrorNote message={error} />
        </div>
      )}
      {!sub && !error && (
        <p className="px-5 pb-7 text-soft sm:px-8">구독을 불러오는 중이에요.</p>
      )}

      {sub && (
        <>
          <section className="px-5 pt-2 pb-7 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{sub.name}</h1>
                <p className="mt-1 text-soft">
                  {sub.category}, {CYCLE_LABEL[sub.cycle]}{" "}
                  {money(sub.amount, sub.currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen("sub")}
                className="btn btn-line"
              >
                구독 수정
              </button>
            </div>

            <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
              {!sub.canceled_on && (
                <div>
                  <dt className="text-sm text-soft">다음 결제일</dt>
                  <dd className="text-xl font-medium">
                    {shortDate(sub.next_billing_on)}, {dday(days)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-sm text-soft">지금까지 낸 돈</dt>
                <dd className="text-xl font-medium">
                  {hasUsd && "약 "}
                  {won(paidTotal)} ({paid.length}번)
                </dd>
              </div>
            </dl>
          </section>

          <section className="section">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">결제 내역</h2>
              <button
                type="button"
                onClick={() => setOpen("newPayment")}
                className="btn btn-line"
              >
                내역 추가
              </button>
            </div>

            <PaymentTable>
              <tbody>
                {!sub.canceled_on && (
                  <tr className="pay-row text-soft">
                    <td className="[grid-area:date]">
                      {fullDate(sub.next_billing_on)}
                    </td>
                    <td className="text-right tabular-nums [grid-area:amount]">
                      {money(sub.amount, sub.currency)}
                    </td>
                    <td className="[grid-area:state]">결제 예정</td>
                    <td className="[grid-area:action]">{dday(days)}</td>
                  </tr>
                )}
                {payments
                  .slice(0, showAll ? payments.length : FIRST_ROWS)
                  .map((payment) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                      sub={sub}
                      usdRate={usdRate}
                      onEdit={() => setOpen(payment)}
                      onChanged={load}
                      onError={setError}
                    />
                  ))}
              </tbody>
            </PaymentTable>

            {!showAll && payments.length > FIRST_ROWS && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="btn btn-line mt-3 w-full"
              >
                지난 내역 {payments.length - FIRST_ROWS}개 더 보기
              </button>
            )}
          </section>

          <CancelSection
            sub={sub}
            usdRate={usdRate}
            onChanged={load}
            onDeleted={() => router.push("/")}
            onError={setError}
          />
        </>
      )}

      {sub && open === "sub" && (
        <SubscriptionForm
          current={sub}
          onClose={() => setOpen(null)}
          onSaved={closeAndReload}
        />
      )}
      {sub && open !== null && open !== "sub" && (
        <PaymentForm
          sub={sub}
          current={open === "newPayment" ? undefined : open}
          onClose={() => setOpen(null)}
          onSaved={closeAndReload}
        />
      )}
    </>
  );
}
