"use client";

import { useState, type FormEvent } from "react";
import { sum, yearlyWon } from "@/lib/billing";
import { saveUsdRate } from "@/lib/db";
import { won } from "@/lib/format";
import type { Subscription } from "@/lib/types";
import { messageOf } from "./ErrorNote";

// 정리함의 첫 칸: 한 달 합계와, 해지 후보를 끊으면 아낄 수 있는 돈
export default function Summary({
  subs,
  usdRate,
  onRateChange,
  onError,
}: {
  subs: Subscription[];
  usdRate: number;
  onRateChange: (rate: number) => void;
  onError: (message: string) => void;
}) {
  const perYear = sum(subs.map((sub) => yearlyWon(sub, usdRate)));
  const candidates = subs.filter((sub) => sub.is_candidate);
  const saving = sum(candidates.map((sub) => yearlyWon(sub, usdRate)));

  return (
    <div className="grid md:grid-cols-[1.2fr_1fr]">
      <section className="section">
        <h1 className="font-medium">한 달에 내는 돈</h1>
        <p className="mt-1 text-5xl leading-tight font-bold tracking-tight sm:text-6xl">
          {won(perYear / 12)}
        </p>
        <p className="mt-2 text-soft">1년이면 {won(perYear)}이에요.</p>
        {subs.some((sub) => sub.currency === "USD") && (
          <UsdRate rate={usdRate} onChange={onRateChange} onError={onError} />
        )}
      </section>

      <section className="bg-marker px-5 py-7 text-marker-ink sm:px-8 md:rounded-tr-[0.9rem]">
        {candidates.length > 0 ? (
          <>
            <h2 className="font-medium">
              해지 후보 {candidates.length}개를 끊으면 1년에
            </h2>
            <p className="mt-1 text-4xl leading-tight font-bold tracking-tight">
              {won(saving)}
            </p>
            <p className="font-medium">아낄 수 있어요.</p>
            <p className="mt-4">
              {candidates.map((sub) => sub.name).join(", ")}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">안 쓰는 구독이 있나요?</h2>
            <p className="mt-2">
              아래 목록에서 해지 후보로 표시해 보세요. 끊으면 1년에 얼마를
              아끼는지 여기에 보여요.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

// 달러 구독을 원으로 바꿀 때 쓰는 환율. 누르면 고칠 수 있다.
function UsdRate({
  rate,
  onChange,
  onError,
}: {
  rate: number;
  onChange: (rate: number) => void;
  onError: (message: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newRate = Number(new FormData(event.currentTarget).get("rate"));
    try {
      await saveUsdRate(newRate);
      onChange(newRate);
      setIsEditing(false);
    } catch (error) {
      onError(messageOf(error));
    }
  }

  if (!isEditing) {
    return (
      <p className="mt-4 text-sm text-soft">
        달러 구독은 1달러를 {won(rate)}으로 계산했어요.{" "}
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="link -my-2 py-2"
        >
          환율 바꾸기
        </button>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
      <label className="flex items-center gap-2">
        1달러
        <input
          name="rate"
          type="number"
          inputMode="decimal"
          required
          min="1"
          max="99999"
          step="0.01"
          defaultValue={rate}
          autoFocus
          onWheel={(event) => event.currentTarget.blur()}
          className="field w-28!"
        />
        원
      </label>
      <button className="btn btn-line">저장</button>
    </form>
  );
}
