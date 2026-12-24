"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

// 로그인한 사람에게만 안쪽 화면을 보여주고, 아니면 로그인 화면으로 보낸다.
export default function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // 처음에 한 번, 그리고 로그인이나 로그아웃을 할 때마다 불린다.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(Boolean(session));
      if (!session) router.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  return isLoggedIn ? children : null;
}
