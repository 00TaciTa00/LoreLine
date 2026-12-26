"use client";

import { useState } from "react";

import { type ReorderStep, toIndexForStep } from "@/lib/timeline/reorder";

/**
 * 끌어서 재정렬하는 공통 동작.
 *
 * 사건·공간·인물 목록과 격자 머릿행이 같은 방식으로 동작하므로 상태와
 * 핸들러를 여기 모은다. 세로 목록이 기본이고, 가로로 늘어선 것은
 * `axis: "horizontal"`을 준다.
 *
 * 삽입 위치는 **화면에 보이는 목록 기준의 "틈" 번호**로 들고 있는다.
 * 0이면 첫 항목 앞, length면 마지막 항목 뒤다. 삽입선을 그릴 때와 서버로 보낼
 * 때 기준이 다르면 한 항목에 선이 두 개 그려지는 식으로 어긋나므로, 화면 기준
 * 하나만 유지하다가 놓는 순간에 한 번만 변환한다.
 *
 * HTML5 드래그는 터치·키보드로 동작하지 않는다. 그래서 한 칸씩 옮기는
 * `move`를 함께 내준다(components/ui/ReorderButtons.tsx가 쓴다). 끌기와 같은
 * onReorder로 이어지고 `enabled` 규칙도 같이 따른다.
 */
/**
 * 끌 수 없을 때는 빈 객체가 나온다. 그대로 펼쳐 쓰면 draggable 속성과
 * 핸들러가 붙지 않아 자연스럽게 드래그가 꺼진다.
 */
type ItemProps =
  | {
      draggable: true;
      onDragStart: (e: React.DragEvent) => void;
      onDragEnd: () => void;
      onDragOver: (e: React.DragEvent) => void;
      onDrop: (e: React.DragEvent) => void;
    }
  | Record<string, never>;

export type DragReorder = {
  draggingId: number | null;
  /** 이 자리(틈)에 삽입선을 그릴지 */
  showLineAt: (gap: number) => boolean;
  itemProps: (id: number, index: number) => ItemProps;
  /** 목록 바깥으로 나가면 삽입선을 지운다 */
  containerProps:
    { onDragLeave: (e: React.DragEvent) => void } | Record<string, never>;
  /**
   * 항목이 아닌 자리(항목 옆에 고정된 칸 등)에 붙인다. 끄는 동안 그 위에서
   * 놓아도 마지막으로 가리킨 틈에 들어간다. 삽입선은 보이는데 놓으면 아무
   * 일도 없는 자리가 생기지 않게 하려는 것이다.
   *
   * 이 목록에서 시작하지 않은 끌기는 건드리지 않고 흘려보낸다.
   */
  gapProps:
    | {
        onDragOver: (e: React.DragEvent) => void;
        onDrop: (e: React.DragEvent) => void;
      }
    | Record<string, never>;
  /** 버튼으로 그 방향에 한 칸 옮길 자리가 있는지. 끌 수 없을 때는 늘 false. */
  canMove: (id: number, step: ReorderStep) => boolean;
  /** 버튼으로 한 칸 옮긴다. 갈 곳이 없거나 저장 중이면 아무 일도 하지 않는다. */
  move: (id: number, step: ReorderStep) => void;
  /** 앞선 순서 변경을 저장하는 중 */
  isBusy: boolean;
  /** 버튼으로 옮긴 결과. 화면 낭독기에 읽어 줄 문장이다. */
  announcement: string;
  /** 지금 화면 순서에서 이 항목의 자리. 없으면 -1. */
  positionOf: (id: number) => number;
};

export function useDragReorder(
  /** 현재 화면 순서의 id 목록 */
  ids: number[],
  /** 끌던 항목을 제외한 목록 기준의 삽입 위치로 호출된다 */
  onReorder: (id: number, toIndex: number) => void,
  options?: {
    /**
     * false면 끌 수 없다. 목록이 걸러져 있을 때 쓴다. 보이는 것만 놓고
     * 순서를 바꾸면 숨은 항목 사이 어디에 놓였는지 알 수 없어, 놓은 자리와
     * 실제 결과가 어긋난다.
     */
    enabled?: boolean;
    /**
     * 끌기 방향. 기본은 세로 목록이다. 격자 머릿행처럼 가로로 늘어선 것은
     * "horizontal"을 준다. 둘의 차이는 포인터가 항목의 어느 쪽 절반에
     * 있는지 재는 축뿐이다.
     */
    axis?: "vertical" | "horizontal";
    /**
     * 앞선 순서 변경을 저장하는 중이면 true. 그동안 버튼 이동을 받지 않는다.
     * 버튼은 끌기와 달리 연달아 누르기 쉬운데, 요청이 겹치면 먼저 끝난
     * 재조회가 뒤 요청의 낙관적 갱신을 덮어 순서가 잠깐 되돌아간다.
     */
    busy?: boolean;
    /** 옮긴 결과를 알릴 때 쓸 항목 이름 */
    labelOf?: (id: number) => string;
    /**
     * 마지막 순서 변경이 저장에 실패했으면 true. 화면은 원래 순서로
     * 되돌아가는데 "옮겼다"는 알림이 그대로 남으면 거짓이 되므로 바꿔 읽는다.
     */
    failed?: boolean;
  },
): DragReorder {
  const enabled = options?.enabled ?? true;
  const axis = options?.axis ?? "vertical";
  const isBusy = options?.busy ?? false;
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropGap, setDropGap] = useState<number | null>(null);
  const [moveAnnouncement, setAnnouncement] = useState("");
  const announcement = options?.failed
    ? "순서를 저장하지 못해 원래대로 되돌렸습니다"
    : moveAnnouncement;
  const positionOf = (id: number) => ids.indexOf(id);

  function reset() {
    setDraggingId(null);
    setDropGap(null);
  }

  function handleDrop() {
    if (draggingId !== null && dropGap !== null) {
      // 끌던 항목을 빼고 나면 뒤쪽 자리는 하나씩 당겨진다.
      const fromIndex = ids.indexOf(draggingId);
      const toIndex =
        fromIndex !== -1 && fromIndex < dropGap ? dropGap - 1 : dropGap;
      onReorder(draggingId, toIndex);
    }
    reset();
  }

  if (!enabled) {
    return {
      draggingId: null,
      showLineAt: () => false,
      itemProps: () => ({}),
      containerProps: {},
      gapProps: {},
      canMove: () => false,
      move: () => {},
      isBusy,
      announcement,
      positionOf,
    };
  }

  return {
    draggingId,
    isBusy,
    announcement,
    positionOf,

    canMove: (id, step) => toIndexForStep(ids, id, step) !== null,

    move: (id, step) => {
      if (isBusy) return;
      const toIndex = toIndexForStep(ids, id, step);
      if (toIndex === null) return;

      onReorder(id, toIndex);
      // "카슬: 5개 중 2번째". 조사(을/를)를 고를 필요가 없는 꼴로 둔다.
      const label = options?.labelOf?.(id) ?? "";
      setAnnouncement(
        `${label ? `${label}: ` : ""}${ids.length}개 중 ${toIndex + 1}번째`,
      );
    },

    showLineAt: (gap) => draggingId !== null && dropGap === gap,

    itemProps: (id, index) => ({
      draggable: true,

      onDragStart: (e) => {
        setDraggingId(id);
        e.dataTransfer.effectAllowed = "move";
        // Firefox는 데이터가 설정돼야 드래그를 시작한다.
        e.dataTransfer.setData("text/plain", String(id));
      },

      onDragEnd: reset,

      onDragOver: (e) => {
        if (draggingId === null) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";

        // 항목의 앞/뒤 절반 중 어디에 있는지로 삽입할 틈을 정한다.
        const rect = e.currentTarget.getBoundingClientRect();
        const isAfter =
          axis === "horizontal"
            ? e.clientX > rect.left + rect.width / 2
            : e.clientY > rect.top + rect.height / 2;
        setDropGap(isAfter ? index + 1 : index);
      },

      onDrop: (e) => {
        e.preventDefault();
        handleDrop();
      },
    }),

    gapProps: {
      onDragOver: (e) => {
        if (draggingId === null) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      },

      onDrop: (e) => {
        if (draggingId === null) return;
        e.preventDefault();
        handleDrop();
      },
    },

    containerProps: {
      onDragLeave: (e) => {
        // 자식 사이를 오갈 때는 무시하고, 목록 밖으로 나갔을 때만 지운다.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDropGap(null);
        }
      },
    },
  };
}
