"use client";

import type { EventItem } from "@/lib/api/types";
import { EntityChip } from "@/components/ui/EntityChip";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import { richTextToPlainText } from "@/components/ui/RichTextEditor";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import { formatDisplayTime } from "@/lib/timeline/display-time";

type EventCardListProps = {
  /** 작중 시간순(sort_key)으로 정렬된 사건들 */
  events: EventItem[];
  onSelectEvent: (eventId: number) => void;
  /** 드래그로 순서를 바꿨을 때. 제자리면 호출되지 않는다. */
  onReorder: (eventId: number, toIndex: number) => void;
  /** 앞선 순서 변경을 저장하는 중. 그동안 옮기기 버튼이 잠긴다. */
  isReordering: boolean;
  /** 마지막 순서 변경이 저장에 실패했는지 */
  reorderFailed: boolean;
};

/**
 * "전체" 탭의 표시 형식. 축(공간/인물)으로 나누지 않고 모든 사건을
 * 작중 시간순 카드 목록으로 늘어놓는다.
 *
 * 카드를 끌어 순서를 바꿀 수 있다. HTML5 드래그는 터치와 키보드로는 쓸 수
 * 없으므로 카드 옆에 한 칸씩 옮기는 버튼을 둔다. 멀리 옮길 때는 사건 수정
 * 팝업의 "작중 순서" 선택이 더 빠르다.
 */
export function EventCardList({
  events,
  onSelectEvent,
  onReorder,
  isReordering,
  reorderFailed,
}: EventCardListProps) {
  const drag = useDragReorder(
    events.map((e) => e.id),
    onReorder,
    {
      busy: isReordering,
      failed: reorderFailed,
      labelOf: (id) => events.find((e) => e.id === id)?.title ?? "",
    },
  );

  return (
    <div className="h-full overflow-y-auto px-4 py-4 sm:px-6">
      <ul
        className="mx-auto flex max-w-3xl flex-col gap-2"
        {...drag.containerProps}
      >
        {events.map((event, index) => {
          const preview = event.description
            ? richTextToPlainText(event.description)
            : "";
          const isDragging = drag.draggingId === event.id;

          return (
            <li
              key={event.id}
              {...drag.itemProps(event.id, index)}
              className={isDragging ? "opacity-40" : ""}
            >
              {/* 이 카드 바로 앞에 놓인다는 표시 */}
              {drag.showLineAt(index) && (
                <div className="mb-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
              )}

              {/*
                카드 전체가 버튼이라 옮기기 버튼을 안에 넣을 수 없다(버튼 중첩).
                옆에 형제로 둔다.
              */}
              <div className="flex items-stretch gap-1">
                <button
                  type="button"
                  onClick={() => onSelectEvent(event.id)}
                  className="min-w-0 flex-1 cursor-grab rounded-lg border border-zinc-200 border-l-4 px-4 py-3 text-left transition-colors hover:border-zinc-400 hover:bg-zinc-50 active:cursor-grabbing dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
                  style={{ borderLeftColor: event.era?.color ?? "transparent" }}
                >
                  <p className="text-xs text-zinc-500">
                    {formatDisplayTime(event)}
                  </p>
                  <p className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-50">
                    {event.title}
                  </p>

                  {preview && (
                    <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                      {preview}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-1">
                    {event.places.map((p) => (
                      <EntityChip
                        key={`place-${p.id}`}
                        name={p.name}
                        color={p.color}
                      />
                    ))}
                    {event.characters.map((c) => (
                      <EntityChip
                        key={`character-${c.id}`}
                        name={c.name}
                        color={c.color}
                      />
                    ))}
                  </div>
                </button>
                <ReorderButtons
                  drag={drag}
                  id={event.id}
                  label={event.title}
                  layout="column"
                />
              </div>

              {/* 마지막 카드 뒤에 놓는 경우 (틈 번호가 목록 길이와 같을 때) */}
              {index === events.length - 1 &&
                drag.showLineAt(events.length) && (
                  <div className="mt-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                )}
            </li>
          );
        })}
      </ul>
      <ReorderAnnouncer message={drag.announcement} />
    </div>
  );
}
