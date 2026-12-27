"use client";

import { useEffect, useRef } from "react";

import type { DragReorder } from "@/lib/hooks/useDragReorder";
import type { ReorderStep } from "@/lib/timeline/reorder";

type ReorderButtonsProps = {
  /** 같은 목록의 끌기와 상태·규칙을 나눠 쓴다 */
  drag: DragReorder;
  id: number;
  /** 화면 낭독기가 읽을 항목 이름 */
  label: string;
  /** 항목이 늘어선 방향. 화살표와 이름표가 달라진다. */
  axis?: "vertical" | "horizontal";
  /** 두 버튼을 놓는 방향. 카드처럼 키가 큰 항목 옆에서는 세로로 쌓는다. */
  layout?: "row" | "column";
};

const STEPS: {
  step: ReorderStep;
  glyph: Record<"vertical" | "horizontal", string>;
  word: Record<"vertical" | "horizontal", string>;
}[] = [
  {
    step: -1,
    glyph: { vertical: "↑", horizontal: "←" },
    word: { vertical: "위로", horizontal: "왼쪽으로" },
  },
  {
    step: 1,
    glyph: { vertical: "↓", horizontal: "→" },
    word: { vertical: "아래로", horizontal: "오른쪽으로" },
  },
];

/**
 * 한 칸씩 옮기는 버튼 한 쌍. 끌기의 대체 수단이다.
 *
 * HTML5 드래그는 터치와 키보드로 동작하지 않는다(#3). 진짜 <button>이라
 * 손가락으로 누를 수 있고 Tab·Enter로도 닿는다. 그래서 마우스를 올려야
 * 나타나게 하지 않고 늘 보이게 둔다.
 *
 * 못 누르는 상태를 `disabled`가 아니라 `aria-disabled`로 둔다. 맨 끝으로
 * 옮긴 직후 그 버튼이 disabled가 되면 포커스가 body로 빠져, 키보드로 쓰던
 * 사람이 자리를 잃는다. aria-disabled는 포커스를 그대로 둔다.
 */
export function ReorderButtons({
  drag,
  id,
  label,
  axis = "vertical",
  layout = "row",
}: ReorderButtonsProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const position = drag.positionOf(id);

  // 옮긴 항목이 화면 밖으로 나가면 포커스된 버튼도 같이 사라진다. React는
  // 노드를 옮긴 뒤 포커스만 되살리고 스크롤은 그대로 두므로, 자리가 바뀔
  // 때 이 버튼에 포커스가 있으면 보이는 곳까지만 따라간다.
  useEffect(() => {
    const focused = document.activeElement;
    if (focused && ref.current?.contains(focused)) {
      focused.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [position]);

  return (
    <span
      ref={ref}
      className={`flex shrink-0 ${layout === "column" ? "flex-col justify-center" : "items-center"}`}
    >
      {STEPS.map(({ step, glyph, word }) => {
        const possible = drag.canMove(id, step);
        const usable = possible && !drag.isBusy;

        // 갈 곳이 없으면 바로 흐리게. 저장을 기다리는 동안은 조금 늦게 흐려진다.
        // 대개 금방 끝나서, 누를 때마다 모든 버튼이 깜빡이지 않게 하려는 것이다.
        const state = !possible
          ? "cursor-not-allowed opacity-30"
          : drag.isBusy
            ? "cursor-progress opacity-30 transition-opacity delay-300"
            : "hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50";

        return (
          <button
            key={step}
            type="button"
            aria-label={`${label} ${word[axis]} 옮기기`}
            aria-disabled={!usable}
            onClick={() => {
              if (usable) drag.move(id, step);
            }}
            // 24px이 WCAG 2.5.8의 최소 크기다. 손가락을 생각해 조금 더 준다.
            className={`flex h-7 w-7 items-center justify-center rounded text-sm text-zinc-500 ${state}`}
          >
            <span aria-hidden>{glyph[axis]}</span>
          </button>
        );
      })}
    </span>
  );
}

/**
 * 버튼으로 옮긴 결과를 화면 낭독기에 알린다.
 *
 * 옮긴 뒤에도 포커스는 같은 버튼에 남아 있어, 알리지 않으면 무슨 일이
 * 일어났는지 들을 방법이 없다. 내용이 바뀔 때만 읽히므로 처음부터 화면에
 * 있어야 한다. 조건부로 그리면 첫 알림이 묻힌다.
 */
export function ReorderAnnouncer({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="sr-only"
      // sr-only는 position:absolute라, 위치가 잡힌 조상이 없으면 스크롤 상자를
      // 빠져나가 문서 기준으로 놓인다. 긴 목록 끝에 두면 그만큼 문서가
      // 길어져 페이지 전체가 스크롤되고, 고정해 둔 머릿행과 하단 메뉴가
      // 밀려 올라간다. 화면에 붙여(fixed) 어디에 두든 자리를 차지하지 않게 한다.
      style={{ position: "fixed", top: 0, left: 0 }}
    >
      {message}
    </p>
  );
}
