import Link from "next/link";
import { daysUntil, todayText } from "@/lib/billing";
import { CYCLE_LABEL, dday, money, shortDate } from "@/lib/format";
import type { Subscription } from "@/lib/types";

// 결제일이 가까운 순서로 보여주는 구독 목록
export default function SubscriptionList({
  subs,
  onToggleCandidate,
}: {
  subs: Subscription[];
  onToggleCandidate: (sub: Subscription) => void;
}) {
  const today = todayText();

  return (
    <ul className="divide-y divide-line">
      {subs.map((sub) => {
        const days = daysUntil(sub.next_billing_on, today);
        const isSoon = days <= 3;

        return (
          <li key={sub.id} className="sub-row py-4">
            <span
              className={`flex h-9 items-center justify-center rounded-md text-sm font-medium tabular-nums [grid-area:day] ${
                isSoon ? "bg-ink text-paper" : "border border-line text-soft"
              }`}
            >
              {dday(days)}
            </span>

            <p className="[grid-area:name]">
              <Link
                href={`/subscriptions/${sub.id}`}
                data-on={sub.is_candidate}
                className="marker box-decoration-clone text-lg font-medium underline-offset-4 hover:underline"
              >
                {sub.name}
              </Link>
            </p>
            <p className="text-sm text-soft [grid-area:meta]">
              {sub.category}, {CYCLE_LABEL[sub.cycle]}
              <span className="block md:hidden">
                {shortDate(sub.next_billing_on)}
              </span>
            </p>
            <p className="text-soft [grid-area:date] max-md:hidden">
              {shortDate(sub.next_billing_on)}
            </p>
            <p className="text-right text-lg font-medium whitespace-nowrap tabular-nums [grid-area:amount]">
              {money(sub.amount, sub.currency)}
            </p>

            <button
              type="button"
              aria-pressed={sub.is_candidate}
              onClick={() => onToggleCandidate(sub)}
              className={`min-h-11 justify-self-end rounded-lg border px-3 text-sm font-medium [grid-area:mark] ${
                sub.is_candidate
                  ? "border-marker bg-marker text-marker-ink"
                  : "border-line text-soft hover:bg-wash"
              }`}
            >
              해지 후보
            </button>
          </li>
        );
      })}
    </ul>
  );
}
