/**
 * 끌어서 옮길 수 있다는 표시(점 여섯 개).
 *
 * 그림일 뿐이고 누르는 대상이 아니다. 끌기는 항목 전체가 받고, 터치와
 * 키보드는 옆의 ↑↓ 단추(ReorderButtons)로 옮긴다.
 */
export function DragHandle({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="18"
      viewBox="0 0 14 18"
      fill="currentColor"
      className={`shrink-0 text-zinc-400 dark:text-zinc-600 ${className}`}
    >
      <circle cx="4" cy="4" r="1.5" />
      <circle cx="10" cy="4" r="1.5" />
      <circle cx="4" cy="9" r="1.5" />
      <circle cx="10" cy="9" r="1.5" />
      <circle cx="4" cy="14" r="1.5" />
      <circle cx="10" cy="14" r="1.5" />
    </svg>
  );
}
