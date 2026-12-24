"use client";

import { useState, type FormEvent } from "react";
import { todayText } from "@/lib/billing";
import { deletePayment, deleteReceipt, savePayment } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/format";
import type { Currency, Payment, PaymentStatus, Subscription } from "@/lib/types";
import Choice from "./Choice";
import ConfirmButton from "./ConfirmButton";
import ErrorNote, { messageOf } from "./ErrorNote";
import Modal from "./Modal";

// 결제 내역을 추가하거나 고치는 창. current가 있으면 고치는 창이 된다.
export default function PaymentForm({
  sub,
  current,
  onClose,
  onSaved,
}: {
  sub: Subscription;
  current?: Payment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // 저장, 삭제처럼 시간이 걸리는 일을 하고 나서 창을 닫는다.
  async function run(work: () => Promise<void>) {
    setIsSaving(true);
    try {
      await work();
      onSaved();
    } catch (error) {
      setError(messageOf(error));
      setIsSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      subscription_id: sub.id,
      paid_on: String(form.get("paid_on")),
      amount: Number(form.get("amount")),
      currency: form.get("currency") as Currency,
      status: form.get("status") as PaymentStatus,
    };
    run(() => savePayment(input, current));
  }

  return (
    <Modal
      title={current ? "결제 내역 수정" : "결제 내역 추가"}
      onClose={onClose}
    >
      <p className="mt-1 text-soft">{sub.name}</p>
      <form onSubmit={handleSubmit} className="mt-5 grid gap-5">
        <label>
          <span className="mb-1.5 block font-medium">결제한 날</span>
          <input
            name="paid_on"
            type="date"
            required
            min="2000-01-01"
            max={todayText()}
            defaultValue={current?.paid_on ?? todayText()}
            className="field"
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label>
            <span className="mb-1.5 block font-medium">금액</span>
            <input
              name="amount"
              type="number"
              inputMode="decimal"
              required
              min="0"
              max="99999999"
              step="0.01"
              defaultValue={current?.amount ?? sub.amount}
              onWheel={(event) => event.currentTarget.blur()}
              className="field"
            />
          </label>
          <Choice
            label="돈의 종류"
            name="currency"
            defaultValue={current?.currency ?? sub.currency}
            options={[
              { value: "KRW", text: "원" },
              { value: "USD", text: "달러" },
            ]}
          />
        </div>

        <Choice
          label="상태"
          name="status"
          defaultValue={current?.status ?? "paid"}
          options={Object.entries(STATUS_LABEL).map(([value, text]) => ({
            value,
            text,
          }))}
        />

        {current && (
          <div className="flex flex-wrap gap-x-5">
            <ConfirmButton
              text="이 내역 삭제"
              confirmText="한 번 더 누르면 삭제돼요"
              onConfirm={() => run(() => deletePayment(current))}
            />
            {current.receipt_path && (
              <ConfirmButton
                text="영수증만 삭제"
                confirmText="한 번 더 누르면 영수증이 삭제돼요"
                onConfirm={() => run(() => deleteReceipt(current))}
              />
            )}
          </div>
        )}

        <ErrorNote message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-line">
            취소
          </button>
          <button disabled={isSaving} className="btn btn-main">
            {current ? "저장" : "추가"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
