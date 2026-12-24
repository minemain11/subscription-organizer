"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import CategoryChart from "@/components/CategoryChart";
import ErrorNote, { messageOf } from "@/components/ErrorNote";
import SubscriptionForm from "@/components/SubscriptionForm";
import SubscriptionList from "@/components/SubscriptionList";
import Summary from "@/components/Summary";
import { DEFAULT_USD_RATE } from "@/lib/billing";
import { loadSubscriptions, loadUsdRate, setCandidate } from "@/lib/db";
import { fullDate } from "@/lib/format";
import type { Subscription } from "@/lib/types";
import { useLoad } from "@/lib/use-load";

// 첫 화면: 한 달 합계, 구독 목록, 분야별 그래프
export default function HomePage() {
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [usdRate, setUsdRate] = useState(DEFAULT_USD_RATE);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [subs, rate] = await Promise.all([
        loadSubscriptions(),
        loadUsdRate(),
      ]);
      setSubs(subs);
      setUsdRate(rate);
      setError("");
    } catch (error) {
      setError(messageOf(error));
    }
  }, []);
  useLoad(load);

  async function toggleCandidate(sub: Subscription) {
    const change = (is_candidate: boolean) =>
      setSubs(
        (subs) =>
          subs?.map((item) =>
            item.id === sub.id ? { ...item, is_candidate } : item,
          ) ?? null,
      );

    change(!sub.is_candidate); // 기다리지 않게 화면부터 바꾼다.
    try {
      await setCandidate(sub.id, !sub.is_candidate);
    } catch (error) {
      change(sub.is_candidate); // 저장하지 못했으면 되돌린다.
      setError(messageOf(error));
    }
  }

  const active = subs?.filter((sub) => !sub.canceled_on) ?? [];
  const canceled = subs?.filter((sub) => sub.canceled_on) ?? [];
  const addButton = (
    <button
      type="button"
      onClick={() => setIsAdding(true)}
      className="btn btn-main"
    >
      구독 추가
    </button>
  );

  return (
    <>
      {error && (
        <div className="page-error">
          <ErrorNote message={error} />
        </div>
      )}

      {!subs && !error && (
        <p className="section text-soft">구독을 불러오는 중이에요.</p>
      )}

      {subs && active.length === 0 && (
        <section className="section py-16 text-center">
          <h1 className="text-2xl font-bold">첫 구독을 정리함에 넣어 보세요</h1>
          <p className="mt-2 mb-6 text-soft">
            이름, 금액, 결제일만 적으면 한 달 합계와 다음 결제일을 알려 드려요.
          </p>
          {addButton}
        </section>
      )}

      {active.length > 0 && (
        <>
          <Summary
            subs={active}
            usdRate={usdRate}
            onRateChange={setUsdRate}
            onError={setError}
          />

          <section className="section">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">결제일이 가까운 순서</h2>
              {addButton}
            </div>
            <SubscriptionList subs={active} onToggleCandidate={toggleCandidate} />
          </section>

          <section className="section">
            <h2 className="text-xl font-bold">분야별 한 달 구독료</h2>
            {active.some((sub) => sub.is_candidate) && (
              <p className="mt-1 flex items-center gap-2 text-sm text-soft">
                <span className="size-3 rounded-sm bg-[var(--marker-bar)]" />
                해지 후보가 차지하는 금액
              </p>
            )}
            <div className="mt-4">
              <CategoryChart subs={active} usdRate={usdRate} />
            </div>
          </section>
        </>
      )}

      {canceled.length > 0 && (
        <details className="section">
          <summary className="font-medium">
            해지한 구독 {canceled.length}개
          </summary>
          <ul className="mt-3 grid gap-2">
            {canceled.map((sub) => (
              <li key={sub.id} className="flex flex-wrap gap-x-4">
                <Link href={`/subscriptions/${sub.id}`} className="link">
                  {sub.name}
                </Link>
                <span className="text-soft">
                  {fullDate(sub.canceled_on!)}에 해지
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {isAdding && (
        <SubscriptionForm
          onClose={() => setIsAdding(false)}
          onSaved={() => {
            setIsAdding(false);
            load();
          }}
        />
      )}
    </>
  );
}
