"use client";

import type { EventItem } from "@/lib/api/types";
import {
  EraHeading,
  EventRow,
  EventRowItem,
  EventRowList,
} from "@/components/timeline/EventRow";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import { buildEraRuns } from "@/lib/timeline/era-runs";

type EventCardListProps = {
  /** 작중 시간순(sort_key)으로 정렬된 사건들 */
  events: EventItem[];
  onSelectEvent: (eventId: number) => void;
  /** 옆 패널에서 고치고 있는 사건. 그 행을 표시한다. */
  selectedEventId: number | null;
  /** 드래그로 순서를 바꿨을 때. 제자리면 호출되지 않는다. */
  onReorder: (eventId: number, toIndex: number) => void;
  /** 앞선 순서 변경을 저장하는 중. 그동안 옮기기 버튼이 잠긴다. */
  isReordering: boolean;
  /** 마지막 순서 변경이 저장에 실패했는지 */
  reorderFailed: boolean;
};

/**
 * "전체" 탭의 표시 형식. 축(공간/인물)으로 나누지 않고 모든 사건을
 * 작중 시간순으로 늘어놓는다. 기간이 바뀌는 자리마다 제목을 끼워 넣을 뿐
 * 순서는 건드리지 않는다(buildEraRuns).
 *
 * 행을 끌어 순서를 바꿀 수 있다. HTML5 드래그는 터치와 키보드로는 쓸 수
 * 없으므로 행 옆에 한 칸씩 옮기는 버튼을 둔다. 멀리 옮길 때는 사건 수정
 * 팝업의 "작중 순서" 선택이 더 빠르다.
 *
 * 구획이 나뉘어 있어도 끌기는 목록 전체가 한 줄인 것처럼 동작한다. 그래서
 * 자리는 구획 안의 순번이 아니라 전체 목록 기준으로 센다.
 */
export function EventCardList({
  events,
  onSelectEvent,
  selectedEventId,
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

  const runs = buildEraRuns(events);

  return (
    // 좁은 화면에서는 아래에 떠 있는 "새 사건" 단추가 마지막 카드를 가리지
    // 않도록 아래를 넉넉히 비운다.
    <div className="h-full overflow-y-auto px-4 pt-1 pb-24 md:px-8 md:pb-10">
      <div
        className="flex max-w-4xl flex-col gap-4 md:gap-[22px]"
        {...drag.containerProps}
      >
        {runs.map((run) => (
          <section key={run.key}>
            <EraHeading
              name={run.name}
              color={run.color}
              count={run.events.length}
            />
            <EventRowList>
              {run.events.map((event, indexInRun) => {
                const index = run.startIndex + indexInRun;

                return (
                  <EventRowItem
                    key={event.id}
                    {...drag.itemProps(event.id, index)}
                    selected={event.id === selectedEventId}
                    className={drag.draggingId === event.id ? "opacity-40" : ""}
                  >
                    {/* 이 행 바로 앞에 놓인다는 표시 */}
                    {drag.showLineAt(index) && <InsertLine />}

                    {/*
                      행 전체가 버튼이라 옮기기 버튼을 안에 넣을 수 없다(버튼 중첩).
                      옆에 형제로 둔다.
                    */}
                    <div className="flex items-stretch">
                      <EventRow
                        event={event}
                        onSelect={() => onSelectEvent(event.id)}
                        selected={event.id === selectedEventId}
                        draggable
                      />
                      <ReorderButtons
                        drag={drag}
                        id={event.id}
                        label={event.title}
                        layout="column"
                      />
                    </div>

                    {/* 마지막 행 뒤에 놓는 경우 (틈 번호가 목록 길이와 같을 때) */}
                    {index === events.length - 1 &&
                      drag.showLineAt(events.length) && <InsertLine />}
                  </EventRowItem>
                );
              })}
            </EventRowList>
          </section>
        ))}
      </div>
      <ReorderAnnouncer message={drag.announcement} />
    </div>
  );
}

function InsertLine() {
  return <div className="h-0.5 bg-zinc-900 dark:bg-zinc-50" />;
}
