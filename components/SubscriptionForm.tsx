"use client";

import { useState, type FormEvent } from "react";
import { todayText } from "@/lib/billing";
import { saveSubscription } from "@/lib/db";
import { CATEGORIES, type Currency, type Cycle, type Subscription } from "@/lib/types";
import Choice from "./Choice";
import ErrorNote, { messageOf } from "./ErrorNote";
import Modal from "./Modal";

// 구독을 추가하거나 고치는 창. current가 있으면 고치는 창이 된다.
export default function SubscriptionForm({
  current,
  onClose,
  onSaved,
}: {
  current?: Subscription;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")).trim(),
      category: String(form.get("category")),
      amount: Number(form.get("amount")),
      currency: form.get("currency") as Currency,
      cycle: form.get("cycle") as Cycle,
      next_billing_on: String(form.get("next_billing_on")),
    };
    if (!input.name) return setError("구독 이름을 적어 주세요.");

    setIsSaving(true);
    try {
      await saveSubscription(input, current);
      onSaved();
    } catch (error) {
      setError(messageOf(error));
      setIsSaving(false);
    }
  }

  return (
    <Modal title={current ? "구독 수정" : "구독 추가"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-5 grid gap-5">
        <label>
          <span className="mb-1.5 block font-medium">이름</span>
          <input
            name="name"
            required
            maxLength={40}
            defaultValue={current?.name}
            placeholder="예: 음악 스트리밍"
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
              min="0.01"
              max="99999999"
              step="0.01"
              defaultValue={current?.amount}
              // 휠을 굴리다가 금액이 바뀌는 일을 막는다.
              onWheel={(event) => event.currentTarget.blur()}
              className="field"
            />
          </label>
          <Choice
            label="돈의 종류"
            name="currency"
            defaultValue={current?.currency ?? "KRW"}
            options={[
              { value: "KRW", text: "원" },
              { value: "USD", text: "달러" },
            ]}
          />
        </div>

        <Choice
          label="얼마나 자주 결제하나요?"
          name="cycle"
          defaultValue={current?.cycle ?? "monthly"}
          options={[
            { value: "monthly", text: "매달" },
            { value: "yearly", text: "1년마다" },
          ]}
        />

        <label>
          <span className="mb-1.5 block font-medium">분야</span>
          <select
            name="category"
            defaultValue={current?.category}
            className="field"
          >
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>

        {current?.canceled_on ? (
          // 해지한 구독은 결제일을 바꿀 일이 없어서 값만 그대로 보낸다.
          <input
            type="hidden"
            name="next_billing_on"
            value={current.next_billing_on}
          />
        ) : (
          <label>
            <span className="mb-1.5 block font-medium">
              {current ? "다음 결제일" : "첫 결제일"}
            </span>
            <input
              name="next_billing_on"
              type="date"
              required
              min={current ? todayText() : "2000-01-01"}
              max="2099-12-31"
              defaultValue={current?.next_billing_on ?? todayText()}
              className="field"
            />
            {!current && (
              <span className="mt-1.5 block text-sm text-soft">
                지난 날짜를 적으면 그때부터 오늘까지의 결제 내역을 자동으로
                채워요.
              </span>
            )}
          </label>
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
