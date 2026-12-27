"use client";

import type { TimelineViewMode } from "@/store/useTimelineViewStore";

const OPTIONS: { value: TimelineViewMode; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "flow", label: "흐름" },
  { value: "era", label: "기간별" },
  { value: "place", label: "공간별" },
  { value: "character", label: "인물별" },
];

type ViewToggleProps = {
  value: TimelineViewMode;
  onChange: (mode: TimelineViewMode) => void;
};

/**
 * 타임라인을 어떤 모양으로 볼지 고르는 칸 나눔 단추.
 *
 * 좁은 화면에서는 화면 폭을 채우고 칸마다 높이를 키워(38px) 엄지로 누르기
 * 쉽게 한다. 넓은 화면에서는 글자 폭만큼만 차지한다.
 */
export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div
      role="group"
      aria-label="보기 방식"
      className="flex w-full rounded-lg bg-zinc-100 p-[3px] md:w-auto dark:bg-zinc-800"
    >
      {OPTIONS.map((opt) => {
        const isActive = value === opt.value;

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            // 고른 칸은 색과 굵기로만 달라 보인다. 화면 낭독기에는 눌림 상태로 알린다.
            aria-pressed={isActive}
            // 좁은 화면에서는 다섯 칸이 한 줄에 들어가야 해서 옆 여백을 줄인다.
            className={`h-[38px] flex-1 rounded-md px-1 text-[13px] whitespace-nowrap md:h-auto md:flex-none md:px-3.5 md:py-[7px] ${
              isActive
                ? "bg-white font-bold text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
