import { useEffect } from "react";

// 화면을 처음 열 때, 그리고 다른 앱을 보다가 돌아올 때마다 새로 불러온다.
// 화면을 켜 둔 채 날짜가 바뀌어도 D-day가 어제 것으로 남지 않는다.
export function useLoad(load: () => void) {
  useEffect(() => {
    load();

    const reload = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [load]);
}
