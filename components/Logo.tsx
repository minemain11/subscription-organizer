// 칸이 나뉜 정리함 모양. 한 칸에 형광펜을 칠했다.
export default function Logo() {
  return (
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
      <path d="M14 1.5h6.5a6 6 0 0 1 6 6V16H14z" fill="var(--marker-bar)" />
      <g fill="none" stroke="var(--ink)" strokeWidth="2">
        <path d="M1.5 16h25M14 1.5V16" />
        <rect x="1.5" y="1.5" width="25" height="25" rx="6" />
      </g>
    </svg>
  );
}
