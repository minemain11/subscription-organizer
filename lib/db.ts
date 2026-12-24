// Supabase에서 읽고 쓰는 일은 모두 이 파일에 모았다.
// "내 것만" 거르는 코드는 여기에 없다. supabase/schema.sql의 보안 규칙(RLS)이 데이터베이스에서 걸러 준다.

import { DEFAULT_USD_RATE, dayOf, passedBillings, todayText } from "./billing";
import { supabase } from "./supabase";
import type {
  Payment,
  PaymentInput,
  Subscription,
  SubscriptionInput,
} from "./types";

type Result<T> = { data: T; error: { message: string; code?: string } | null };

// Supabase는 실패해도 멈추지 않고 error에 이유를 담아 준다.
// 실패하면 여기서 멈추고, 화면이 catch로 받아 안내를 보여준다.
function check<T>({ data, error }: Result<T>) {
  if (error?.code === "23505") {
    throw new Error("같은 날짜의 결제 내역이 이미 있어요.");
  }
  if (error?.code === "PGRST205") {
    throw new Error(
      "Supabase에 표가 아직 없어요. supabase/schema.sql을 SQL Editor에서 실행해 주세요.",
    );
  }
  if (error) throw new Error(error.message);
  return data;
}

/* ── 구독 ─────────────────────────────────────────── */

export async function loadSubscriptions(): Promise<Subscription[]> {
  const subs: Subscription[] =
    check(await supabase.from("subscriptions").select("*")) ?? [];

  const today = todayText();
  const updated = await Promise.all(subs.map((sub) => fillPayments(sub, today)));

  // 결제일이 가까운 순서
  return updated.sort((a, b) =>
    a.next_billing_on.localeCompare(b.next_billing_on),
  );
}

// 결제일이 지났으면 결제 내역을 적고, 다음 결제일을 앞으로 옮긴다.
async function fillPayments(sub: Subscription, today: string) {
  if (sub.canceled_on) return sub;

  const { dates, next } = passedBillings(sub, today);
  if (dates.length === 0) return sub;

  const rows = dates.map((paid_on) => ({
    subscription_id: sub.id,
    paid_on,
    amount: sub.amount,
    currency: sub.currency,
  }));
  // 같은 날짜가 이미 있으면 건너뛴다. 화면을 두 개 열어 놓아도 두 번 적히지 않는다.
  check(
    await supabase.from("payments").upsert(rows, {
      onConflict: "subscription_id,paid_on",
      ignoreDuplicates: true,
    }),
  );
  check(
    await supabase
      .from("subscriptions")
      .update({ next_billing_on: next })
      .eq("id", sub.id),
  );
  return { ...sub, next_billing_on: next };
}

// current가 있으면 고치고, 없으면 새로 등록한다.
export async function saveSubscription(
  input: SubscriptionInput,
  current?: Subscription,
) {
  // 날짜를 바꿨을 때만 원래 결제일도 바꾼다(31일 결제가 2월에 28일로 바뀌지 않게).
  const dateChanged = input.next_billing_on !== current?.next_billing_on;
  const row = dateChanged
    ? { ...input, billing_day: dayOf(input.next_billing_on) }
    : input;

  const table = supabase.from("subscriptions");
  check(
    current
      ? await table.update(row).eq("id", current.id)
      : await table.insert(row),
  );
}

export async function setCandidate(id: string, is_candidate: boolean) {
  check(
    await supabase.from("subscriptions").update({ is_candidate }).eq("id", id),
  );
}

// 해지로 표시한다. 결제 내역은 그대로 남는다.
export async function cancelSubscription(id: string) {
  check(
    await supabase
      .from("subscriptions")
      .update({ canceled_on: todayText(), is_candidate: false })
      .eq("id", id),
  );
}

// 다시 구독한다. 쉬는 동안의 결제일은 건너뛰고 오늘 이후의 결제일부터 시작한다.
export async function resumeSubscription(sub: Subscription) {
  const { next } = passedBillings(sub, todayText());
  check(
    await supabase
      .from("subscriptions")
      .update({ canceled_on: null, next_billing_on: next })
      .eq("id", sub.id),
  );
}

// 구독과 결제 내역, 영수증 파일까지 모두 지운다.
export async function deleteSubscription(id: string) {
  const payments = await loadPayments(id);
  const files = payments.flatMap((payment) => payment.receipt_path ?? []);
  if (files.length > 0) {
    check(await supabase.storage.from("receipts").remove(files));
  }
  check(await supabase.from("subscriptions").delete().eq("id", id));
}

/* ── 결제 내역 ─────────────────────────────────────── */

// 결제 내역을 최근 것부터 가져온다. 구독 id를 주면 그 구독 것만 가져온다.
export async function loadPayments(subscriptionId?: string) {
  const payments: Payment[] = [];

  // Supabase는 한 번에 1,000줄까지만 보내 준다. 다 받을 때까지 이어서 부른다.
  while (true) {
    let query = supabase
      .from("payments")
      .select("*")
      .order("paid_on", { ascending: false })
      .order("id")
      .range(payments.length, payments.length + 999);
    if (subscriptionId) query = query.eq("subscription_id", subscriptionId);

    const rows: Payment[] = check(await query) ?? [];
    payments.push(...rows);
    if (rows.length < 1000) return payments;
  }
}

export async function savePayment(input: PaymentInput, current?: Payment) {
  const table = supabase.from("payments");
  check(
    current
      ? await table.update(input).eq("id", current.id)
      : await table.insert(input),
  );
}

export async function deletePayment(payment: Payment) {
  if (payment.receipt_path) {
    check(await supabase.storage.from("receipts").remove([payment.receipt_path]));
  }
  check(await supabase.from("payments").delete().eq("id", payment.id));
}

/* ── 영수증 ───────────────────────────────────────── */

const RECEIPT_TYPES = ["application/pdf", "image/png", "image/jpeg"];
const RECEIPT_MAX = 5 * 1024 * 1024;

export async function uploadReceipt(payment: Payment, file: File) {
  if (!RECEIPT_TYPES.includes(file.type)) {
    throw new Error("영수증은 PDF나 사진(PNG, JPG)만 올릴 수 있어요.");
  }
  if (file.size > RECEIPT_MAX) {
    throw new Error("영수증은 5MB까지 올릴 수 있어요.");
  }

  // 한글 파일 이름은 올릴 수 없어서 이름을 새로 짓는다.
  // 맨 앞 폴더 이름이 내 id여야 보안 규칙을 통과한다.
  const userId = (await supabase.auth.getUser()).data.user?.id;
  const type = file.type.split("/")[1]; // pdf, png, jpeg
  const path = `${userId}/${payment.id}-${Date.now()}.${type}`;

  check(await supabase.storage.from("receipts").upload(path, file));
  await setReceiptPath(payment.id, path);
}

export async function deleteReceipt(payment: Payment) {
  if (!payment.receipt_path) return;
  check(await supabase.storage.from("receipts").remove([payment.receipt_path]));
  await setReceiptPath(payment.id, null);
}

async function setReceiptPath(paymentId: string, receipt_path: string | null) {
  check(
    await supabase.from("payments").update({ receipt_path }).eq("id", paymentId),
  );
}

export async function downloadReceipt(path: string) {
  const file = check(await supabase.storage.from("receipts").download(path));
  if (!file) throw new Error("영수증 파일을 찾지 못했어요.");
  return file;
}

/* ── 환율 ─────────────────────────────────────────── */

// 환율은 사람마다 하나라서 표를 만들지 않고 회원 정보에 함께 둔다.
export async function loadUsdRate(): Promise<number> {
  const { data } = await supabase.auth.getUser();
  return data.user?.user_metadata.usd_rate ?? DEFAULT_USD_RATE;
}

export async function saveUsdRate(usd_rate: number) {
  const { error } = await supabase.auth.updateUser({ data: { usd_rate } });
  if (error) throw error;
}
