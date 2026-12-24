// 문제가 생겼을 때 보여주는 안내
export default function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-stop-wash px-4 py-3 text-stop">
      {message}
    </p>
  );
}

// 잡은 오류에서 사람이 읽을 글자만 꺼낸다.
export function messageOf(error: unknown) {
  const reason = error instanceof Error ? error.message : "";
  if (/fetch|network/i.test(reason)) {
    return "서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 보세요.";
  }
  return reason || "문제가 생겼어요. 잠시 뒤에 다시 해 보세요.";
}
