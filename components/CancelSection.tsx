"use client";

import { useState } from "react";
import { yearlyWon } from "@/lib/billing";
import { cancelSubscription, deleteSubscription, resumeSubscription } from "@/lib/db";
import { fullDate, won } from "@/lib/format";
import type { Subscription } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import { messageOf } from "./ErrorNote";
import Modal from "./Modal";

// 구독 해지, 다시 구독, 완전히 지우기
export default function CancelSection({
  sub,
  usdRate,
  onChanged,
  onDeleted,
  onError,
}: {
  sub: Subscription;
  usdRate: number;
  onChanged: () => void;
  onDeleted: () => void;
  onError: (message: string) => void;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const saving = won(yearlyWon(sub, usdRate));

  async function run(work: () => Promise<void>, done: () => void) {
    try {
      await work();
      setIsAsking(false);
      done();
    } catch (error) {
      setIsAsking(false);
      onError(messageOf(error));
    }
  }

  return (
    <section className="section">
      <h2 className="text-xl font-bold">구독 해지</h2>

      <div className="mt-3 flex items-center justify-between gap-4">
        {sub.canceled_on ? (
          <>
            <p>
              {fullDate(sub.canceled_on)}에 해지했어요.{" "}
              <span className="text-soft">1년에 {saving}을 아끼고 있어요.</span>
            </p>
            <button
              type="button"
              onClick={() => run(() => resumeSubscription(sub), onChanged)}
              className="btn btn-line shrink-0"
            >
              다시 구독
            </button>
          </>
        ) : (
          <>
            <p>
              이제 이 구독을 안 써요.{" "}
              <span className="text-soft">해지하면 1년에 {saving}을 아껴요.</span>
            </p>
            <button
              type="button"
              onClick={() => setIsAsking(true)}
              className="btn btn-stop shrink-0"
            >
              해지
            </button>
          </>
        )}
      </div>

      <div className="mt-3 text-sm">
        <ConfirmButton
          text="이 구독을 정리함에서 완전히 삭제"
          confirmText="한 번 더 누르면 결제 내역과 영수증까지 모두 삭제돼요"
          onConfirm={() => run(() => deleteSubscription(sub.id), onDeleted)}
        />
      </div>

      {isAsking && (
        <Modal title="해지한 구독으로 옮길까요?" onClose={() => setIsAsking(false)}>
          <p className="mt-3">
            한 달 합계에서 빠지고, 결제 내역은 그대로 남아요.
          </p>
          <p className="mt-3 font-medium">
            실제 서비스는 여기서 해지되지 않아요. {sub.name} 사이트나 앱에서도
            꼭 해지하세요.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAsking(false)}
              className="btn btn-line"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => run(() => cancelSubscription(sub.id), onChanged)}
              className="btn btn-stop"
            >
              해지
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
