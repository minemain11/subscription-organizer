"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import ErrorNote, { messageOf } from "@/components/ErrorNote";
import Logo from "@/components/Logo";
import { hasSupabaseKeys, supabase } from "@/lib/supabase";

// Supabase가 알려 주는 오류 이름을 우리말로 바꾼다.
const MESSAGES: Record<string, string> = {
  invalid_credentials: "이메일이나 비밀번호가 달라요.",
  email_not_confirmed: "메일로 받은 확인 링크를 먼저 눌러 주세요.",
  user_already_exists: "이미 가입한 이메일이에요. 로그인해 주세요.",
  weak_password: "비밀번호를 더 길고 어렵게 적어 주세요.",
  email_address_invalid: "이메일 주소를 다시 확인해 주세요.",
  email_address_not_authorized:
    "이 주소로는 확인 메일을 보낼 수 없어요. README.md의 '이메일 확인 끄기'를 봐 주세요.",
  over_email_send_rate_limit:
    "확인 메일을 너무 많이 보냈어요. 한 시간 뒤에 다시 해 보세요.",
};

// 로그인과 회원가입 화면
export default function LoginPage() {
  const router = useRouter();
  const [isJoining, setIsJoining] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // 이미 로그인했거나 방금 로그인했으면 첫 화면으로 보낸다.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const account = {
      email: String(form.get("email")),
      password: String(form.get("password")),
    };

    setIsSending(true);
    setError("");
    setNotice("");

    if (isJoining) {
      const { data, error } = await supabase.auth.signUp(account);
      if (error) {
        setError(MESSAGES[error.code ?? ""] ?? messageOf(error));
      } else if (data.user?.identities?.length === 0) {
        // 이메일 확인을 켜 두면, 이미 가입한 이메일이어도 오류 없이 빈 목록만 온다.
        setError(MESSAGES.user_already_exists);
      } else if (!data.session) {
        setNotice("확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword(account);
      if (error) setError(MESSAGES[error.code ?? ""] ?? messageOf(error));
    }
    setIsSending(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <h1 className="mb-5 flex items-center gap-2.5 px-5 text-2xl font-bold">
        <Logo />
        구독 정리함
      </h1>

      <div className="overflow-hidden rounded-2xl border-[1.5px] border-outline">
        <p className="bg-marker px-5 py-4 text-marker-ink sm:px-8">
          매달 나가는 구독료를 모아 보고, 안 쓰는 구독을 찾아보세요.
        </p>

        {hasSupabaseKeys ? (
          <form onSubmit={handleSubmit} className="grid gap-5 px-5 py-7 sm:px-8">
            <label>
              <span className="mb-1.5 block font-medium">이메일</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className="field"
              />
            </label>
            <label>
              <span className="mb-1.5 block font-medium">비밀번호</span>
              <input
                name="password"
                type="password"
                autoComplete={isJoining ? "new-password" : "current-password"}
                minLength={6}
                required
                className="field"
              />
              {isJoining && (
                <span className="mt-1.5 block text-sm text-soft">
                  6자 이상으로 적어 주세요.
                </span>
              )}
            </label>

            <ErrorNote message={error} />
            {notice && (
              <p role="status" className="rounded-lg bg-wash px-4 py-3">
                {notice}
              </p>
            )}

            <button disabled={isSending} className="btn btn-main">
              {isJoining ? "회원가입" : "로그인"}
            </button>
            <p className="text-center text-soft">
              {isJoining ? "이미 가입했나요?" : "처음 오셨나요?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsJoining(!isJoining);
                  setError("");
                  setNotice("");
                }}
                className="link -my-2 py-2"
              >
                {isJoining ? "로그인" : "회원가입"}
              </button>
            </p>
          </form>
        ) : (
          <SetupGuide />
        )}
      </div>
    </main>
  );
}

// .env.local을 아직 안 만들었을 때 보이는 안내
function SetupGuide() {
  return (
    <div className="px-5 py-7 sm:px-8">
      <h2 className="text-xl font-bold">Supabase를 연결해 주세요</h2>
      <ol className="mt-4 grid list-decimal gap-2 pl-5">
        <li>
          <code>.env.example</code> 파일을 복사해 이름을{" "}
          <code>.env.local</code>로 바꿔요.
        </li>
        <li>Supabase 프로젝트의 주소와 Publishable key를 적어요.</li>
        <li>
          터미널에서 실행 중인 서버를 끄고 <code>npm run dev</code>로 다시 켜요.
        </li>
      </ol>
      <p className="mt-4 text-soft">자세한 순서는 README.md에 있어요.</p>
    </div>
  );
}
