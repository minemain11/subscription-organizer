"use client";

import { supabase } from "@/lib/supabase";

// 로그아웃하면 AuthGuard가 로그인 화면으로 보낸다.
export default function LogoutButton() {
  return (
    <button
      type="button"
      onClick={() => supabase.auth.signOut()}
      className="min-h-11 px-1 text-soft hover:text-ink"
    >
      로그아웃
    </button>
  );
}
