// 앱에서 쓰는 데이터의 모양. supabase/schema.sql의 표와 이름이 같다.

export type Currency = "KRW" | "USD";
export type Cycle = "monthly" | "yearly";
export type PaymentStatus = "paid" | "refunded" | "failed";

// 구독 하나
export type Subscription = {
  id: string;
  name: string;
  category: string;
  amount: number;
  currency: Currency;
  cycle: Cycle;
  billing_day: number; // 원래 결제일(1~31). 31일이 없는 달을 지나도 잊지 않으려고 따로 둔다.
  next_billing_on: string; // 다음 결제일. "2026-12-18" 모양
  is_candidate: boolean; // 해지 후보로 표시했는지
  canceled_on: string | null; // 해지한 날. 아직 쓰고 있으면 null
};

// 결제 내역 한 줄
export type Payment = {
  id: string;
  subscription_id: string;
  paid_on: string; // 결제한 날
  amount: number;
  currency: Currency;
  status: PaymentStatus;
  receipt_path: string | null; // 올려 둔 영수증 파일의 위치. 없으면 null
};

// 화면에서 입력받는 값만 모은 모양
export type SubscriptionInput = Pick<
  Subscription,
  "name" | "category" | "amount" | "currency" | "cycle" | "next_billing_on"
>;
export type PaymentInput = Pick<
  Payment,
  "subscription_id" | "paid_on" | "amount" | "currency" | "status"
>;

export const CATEGORIES = [
  "영상",
  "음악",
  "쇼핑",
  "업무",
  "저장공간",
  "책·뉴스",
  "기타",
];
