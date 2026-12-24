import AuthGuard from "@/components/AuthGuard";
import Frame from "@/components/Frame";
import LogoutButton from "@/components/LogoutButton";

// (main) 폴더 안의 화면은 로그인한 사람만 볼 수 있고, 모두 같은 틀을 쓴다.
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthGuard>
      <Frame action={<LogoutButton />}>{children}</Frame>
    </AuthGuard>
  );
}
