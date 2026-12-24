"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { monthlyWon, toWon } from "@/lib/billing";
import { downloadReceipt, uploadReceipt } from "@/lib/db";
import { fullDate, money, shortDate, STATUS_LABEL, won } from "@/lib/format";
import { saveFile } from "@/lib/save-file";
import type { Payment, Subscription } from "@/lib/types";
import { messageOf } from "./ErrorNote";
import InfoTip from "./InfoTip";

// 청구서처럼 날짜, 총액, 상태, 작업을 한 줄씩 보여주는 표
export function PaymentTable({
  showName = false,
  children,
}: {
  showName?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line">
      <table className="pay-table">
        <thead>
          <tr className="text-sm text-soft *:font-normal">
            <th>날짜</th>
            {showName && <th>구독</th>}
            <th className="text-right">총액</th>
            <th>상태</th>
            <th>작업</th>
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

// 결제 내역 한 줄
export function PaymentRow({
  payment,
  sub,
  usdRate,
  showName = false,
  onEdit,
  onChanged,
  onError,
}: {
  payment: Payment;
  sub: Subscription;
  usdRate: number;
  showName?: boolean;
  onEdit: () => void;
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const tip = explainAmount(payment, sub, usdRate);

  return (
    <tr className="pay-row">
      <td className="whitespace-nowrap [grid-area:date]">
        {/* 여러 구독을 달마다 묶어 볼 때는 연도가 위에 있어서 짧게 쓴다. */}
        {showName ? shortDate(payment.paid_on) : fullDate(payment.paid_on)}
      </td>
      {showName && (
        <td className="max-sm:font-medium [grid-area:name]">
          <Link href={`/subscriptions/${sub.id}`} className="hover:underline">
            {sub.name}
          </Link>
        </td>
      )}
      <td className="text-right whitespace-nowrap tabular-nums [grid-area:amount]">
        {tip && <InfoTip text={tip} />}{" "}
        <span className={payment.status === "paid" ? "" : "text-soft line-through"}>
          {money(payment.amount, payment.currency)}
        </span>
      </td>
      <td
        className={`whitespace-nowrap [grid-area:state] ${
          payment.status === "failed" ? "text-stop" : ""
        }`}
      >
        {STATUS_LABEL[payment.status]}
      </td>
      <td className="whitespace-nowrap [grid-area:action]">
        <span className="flex gap-4">
          <Receipt
            payment={payment}
            fileName={`${sub.name}_${payment.paid_on}`}
            onChanged={onChanged}
            onError={onError}
          />
          <button type="button" onClick={onEdit} className="link">
            수정
          </button>
        </span>
      </td>
    </tr>
  );
}

// 금액 옆 i에 넣을 설명. 설명할 것이 없으면 빈 글자
function explainAmount(payment: Payment, sub: Subscription, usdRate: number) {
  const lines: string[] = [];
  if (payment.currency === "USD") {
    const amount = won(toWon(payment.amount, "USD", usdRate));
    lines.push(`약 ${amount}이에요.`);
    lines.push(`1달러를 ${won(usdRate)}으로 계산했어요.`);
  }
  if (sub.cycle === "yearly") {
    const perMonth = won(monthlyWon({ ...payment, cycle: "yearly" }, usdRate));
    lines.push(`한 달로 나누면 ${perMonth}이에요.`);
  }
  return lines.join("\n");
}

// 영수증이 있으면 내려받기, 없으면 올리기
function Receipt({
  payment,
  fileName,
  onChanged,
  onError,
}: {
  payment: Payment;
  fileName: string;
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const path = payment.receipt_path;

  async function run(work: () => Promise<void>) {
    setIsBusy(true);
    onError("");
    try {
      await work();
    } catch (error) {
      onError(messageOf(error));
    }
    setIsBusy(false);
  }

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // 같은 파일을 다시 골라도 알아차리게 비워 둔다.
    if (!file) return;
    run(async () => {
      await uploadReceipt(payment, file);
      onChanged();
    });
  }

  if (isBusy) return <span className="text-soft">잠시만요</span>;

  if (path) {
    const type = path.split(".").pop();
    return (
      <button
        type="button"
        className="link"
        onClick={() =>
          run(async () =>
            saveFile(await downloadReceipt(path), `${fileName}.${type}`),
          )
        }
      >
        {type === "pdf" ? "PDF 다운로드" : "영수증 다운로드"}
      </button>
    );
  }

  return (
    <label className="link has-focus-visible:outline-2 has-focus-visible:outline-link">
      영수증 올리기
      <input
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        onChange={upload}
        className="sr-only"
      />
    </label>
  );
}
