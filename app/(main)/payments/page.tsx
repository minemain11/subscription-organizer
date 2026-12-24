"use client";

import { useCallback, useState } from "react";
import ErrorNote, { messageOf } from "@/components/ErrorNote";
import PaymentForm from "@/components/PaymentForm";
import { PaymentRow, PaymentTable } from "@/components/PaymentTable";
import { DEFAULT_USD_RATE, sum, toWon } from "@/lib/billing";
import { loadPayments, loadSubscriptions, loadUsdRate } from "@/lib/db";
import { won } from "@/lib/format";
import type { Payment, Subscription } from "@/lib/types";
import { useLoad } from "@/lib/use-load";

// 모든 구독의 결제 내역을 달마다 묶어서 보여주는 화면
export default function PaymentsPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [usdRate, setUsdRate] = useState(DEFAULT_USD_RATE);
  const [year, setYear] = useState("");
  const [subId, setSubId] = useState("");
  const [editing, setEditing] = useState<Payment | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      // 구독을 먼저 불러와야 지난 결제일의 내역이 채워진다.
      const subs = await loadSubscriptions();
      const [payments, rate] = await Promise.all([
        loadPayments(),
        loadUsdRate(),
      ]);
      setSubs(subs);
      setPayments(payments);
      setUsdRate(rate);
      setError("");
    } catch (error) {
      setError(messageOf(error));
    }
  }, []);
  useLoad(load);

  // 내역은 최근 것부터 오기 때문에 years[0]이 가장 최근 해다.
  const years = [...new Set(payments?.map((item) => item.paid_on.slice(0, 4)))];
  const shownYear = years.includes(year) ? year : years[0];

  const shown =
    payments?.filter(
      (item) =>
        item.paid_on.startsWith(shownYear) &&
        (subId === "" || item.subscription_id === subId),
    ) ?? [];
  const months = [...new Set(shown.map((item) => item.paid_on.slice(0, 7)))];

  // 결제가 끝난 것만 더한다. 환불이나 실패는 뺀다.
  const paidTotal = (list: Payment[]) => {
    const paid = list.filter((item) => item.status === "paid");
    const total = sum(
      paid.map((item) => toWon(item.amount, item.currency, usdRate)),
    );
    const hasUsd = paid.some((item) => item.currency === "USD");
    return `${hasUsd ? "약 " : ""}${won(total)}`;
  };

  const subOf = (payment: Payment) =>
    subs.find((sub) => sub.id === payment.subscription_id);

  return (
    <>
      {error && (
        <div className="page-error">
          <ErrorNote message={error} />
        </div>
      )}

      {!payments && !error && (
        <p className="section text-soft">결제 내역을 불러오는 중이에요.</p>
      )}

      {payments?.length === 0 && (
        <section className="section py-16 text-center">
          <h1 className="text-2xl font-bold">아직 결제 내역이 없어요</h1>
          <p className="mt-2 text-soft">
            구독을 추가하면 결제일이 지날 때마다 내역이 저절로 쌓여요.
          </p>
        </section>
      )}

      {payments && payments.length > 0 && (
        <section className="section">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div>
              <h1 className="font-medium">{shownYear}년에 낸 돈</h1>
              <p className="mt-1 text-4xl leading-tight font-bold tracking-tight">
                {paidTotal(shown)}
              </p>
            </div>
            <div className="flex max-w-full gap-2 max-sm:w-full">
              <select
                aria-label="연도"
                value={shownYear}
                onChange={(event) => setYear(event.target.value)}
                className="field w-auto!"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}년
                  </option>
                ))}
              </select>
              <select
                aria-label="구독"
                value={subId}
                onChange={(event) => setSubId(event.target.value)}
                className="field w-auto! min-w-0 max-sm:flex-1"
              >
                <option value="">모든 구독</option>
                {subs.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6">
            {shown.length === 0 ? (
              <p className="text-soft">이 해에는 이 구독의 결제 내역이 없어요.</p>
            ) : (
              <PaymentTable showName>
                {months.map((month) => {
                  const inMonth = shown.filter((item) =>
                    item.paid_on.startsWith(month),
                  );
                  return (
                    <tbody key={month}>
                      <tr>
                        <th
                          colSpan={5}
                          scope="rowgroup"
                          className="bg-wash font-normal"
                        >
                          <span className="flex justify-between gap-4">
                            <b>{Number(month.slice(5))}월</b>
                            <span className="tabular-nums">
                              {paidTotal(inMonth)}
                            </span>
                          </span>
                        </th>
                      </tr>
                      {inMonth.map((payment) => {
                        const sub = subOf(payment);
                        return (
                          sub && (
                            <PaymentRow
                              key={payment.id}
                              payment={payment}
                              sub={sub}
                              usdRate={usdRate}
                              showName
                              onEdit={() => setEditing(payment)}
                              onChanged={load}
                              onError={setError}
                            />
                          )
                        );
                      })}
                    </tbody>
                  );
                })}
              </PaymentTable>
            )}
          </div>
        </section>
      )}

      {editing && (
        <PaymentForm
          sub={subOf(editing)!}
          current={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}
