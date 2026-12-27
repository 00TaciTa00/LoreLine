"use client";

import { useEffect } from "react";

import type { Era, EventItem } from "@/lib/api/types";
import {
  EraHeading,
  EventRow,
  EventRowItem,
  EventRowList,
} from "@/components/timeline/EventRow";
import { buildEraGroups } from "@/lib/timeline/era-groups";

type EventEraGroupsProps = {
  /** 작중 시간순(sort_key)으로 정렬된 사건들 */
  events: EventItem[];
  /** 시간 탭 순서대로 정렬된 기간들 */
  eras: Era[];
  onSelectEvent: (eventId: number) => void;
  /** 옆 패널에서 고치고 있는 사건. 그 행을 표시한다. */
  selectedEventId: number | null;
};

/**
 * "기간별" 탭의 표시 형식.
 *
 * 공간별·인물별과 달리 격자가 아니다. 상위 기간이 곧 구획이라 한 사건이
 * 한 칸에만 들어가므로, 격자로 그리면 칸이 대각선으로 하나씩만 차서 볼 게
 * 없어진다. 대신 기간을 제목으로 두고 그 안에 사건을 늘어놓는다.
 *
 * 전체 보기와 모양은 같고 묶는 법이 다르다. 전체는 작중 순서를 그대로 두고
 * 기간이 바뀌는 자리에 제목만 끼우지만, 여기는 떨어져 있는 사건도 그 기간
 * 구획 하나로 모으고, 사건이 없는 기간도 구획으로 남긴다(buildEraGroups).
 * 구획 안에서는 같은 시점 라벨끼리 붙어 나온다.
 *
 * 여기서는 끌어서 순서를 바꿀 수 없다. 다른 기간 구획으로 행을 옮기는 것이
 * 순서 변경인지 기간 변경인지 뜻이 갈리기 때문이다. 순서는 전체 탭에서, 기간은
 * 사건 수정 팝업에서 바꾼다.
 */
export function EventEraGroups({
  events,
  eras,
  onSelectEvent,
  selectedEventId,
}: EventEraGroupsProps) {
  const groups = buildEraGroups(events, eras);

  // 시간 페이지의 "타임라인에서 보기"는 주소 끝에 #era-<id>를 붙여 보낸다.
  // 그 구획이 보이게 스크롤한다. 스크롤되는 것이 문서가 아니라 이 안쪽
  // 상자라서 직접 옮긴다.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith("era-")) return;

    document.getElementById(id)?.scrollIntoView({ block: "start" });
    // 한 번 쓴 표시는 뗀다. 남겨 두면 보기를 바꿨다 돌아올 때마다 다시
    // 그 구획으로 튄다.
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  }, []);

  return (
    <div className="h-full overflow-y-auto px-4 pt-1 pb-24 md:px-8 md:pb-10">
      <div className="flex max-w-4xl flex-col gap-4 md:gap-[22px]">
        {groups.map((group) => (
          <section key={group.id} id={`era-${group.id}`}>
            <EraHeading
              name={group.name}
              color={group.color}
              count={group.eventCount}
            />

            {group.times.length === 0 ? (
              <p className="pl-[18px] text-sm text-zinc-500 dark:text-zinc-400">
                아직 이 기간의 사건이 없습니다.
              </p>
            ) : (
              <EventRowList>
                {group.times.flatMap((time) =>
                  time.events.map((event) => (
                    <EventRowItem
                      key={event.id}
                      selected={event.id === selectedEventId}
                    >
                      <EventRow
                        event={event}
                        onSelect={() => onSelectEvent(event.id)}
                        selected={event.id === selectedEventId}
                      />
                    </EventRowItem>
                  )),
                )}
              </EventRowList>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
