"use client";

import { useParams, usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { EventCardList } from "@/components/timeline/EventCardList";
import { EventEraGroups } from "@/components/timeline/EventEraGroups";
import { EventFormModal } from "@/components/timeline/EventFormModal";
import { LaneFilter } from "@/components/timeline/LaneFilter";
import { TimelineGrid } from "@/components/timeline/TimelineGrid";
import { ViewToggle } from "@/components/timeline/ViewToggle";
import { buildGrid, laneEventCounts } from "@/lib/timeline/grid";
import {
  placementForInRowDrop,
  placementForRowDrop,
} from "@/lib/timeline/grid-reorder";
import { computeLanes } from "@/lib/timeline/lanes";
import type { EventItem } from "@/lib/api/types";
import { useCharacters, useReorderCharacter } from "@/lib/query/characters";
import { useEras } from "@/lib/query/eras";
import { useEvents, useReorderEvent } from "@/lib/query/events";
import { placementForDrop } from "@/lib/timeline/reorder";
import { usePlaces, useReorderPlace } from "@/lib/query/places";
import { useTimelineViewStore } from "@/store/useTimelineViewStore";

export function WorldTimelineView() {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  const { data: events, isLoading: eventsLoading } = useEvents(worldId);
  const { data: places } = usePlaces(worldId);
  const { data: characters } = useCharacters(worldId);
  const { data: eras } = useEras(worldId);
  const { viewMode, setViewMode } = useTimelineViewStore();
  const reorderEvent = useReorderEvent(worldId);
  const reorderPlace = useReorderPlace(worldId);
  const reorderCharacter = useReorderCharacter(worldId);

  // 격자 열 순서는 지금 보는 축의 것을 고친다.
  const reorderLane = viewMode === "place" ? reorderPlace : reorderCharacter;

  const [modalEvent, setModalEvent] = useState<EventItem | "new" | null>(null);

  // 세계관 목록의 "첫 사건 추가"는 주소에 ?new=event를 붙여 보낸다. 그러면
  // 새 사건 창을 연 채로 시작한다. 주소에서 읽기만 하고 상태로 옮겨 담지
  // 않는다. 옮겨 담으려면 효과 안에서 상태를 바꿔야 해서 한 번 더 그린다.
  const pathname = usePathname();
  const newEventRequested = useSearchParams().get("new") === "event";
  const shownModalEvent = modalEvent ?? (newEventRequested ? "new" : null);

  function closeModal() {
    setModalEvent(null);
    // 창을 닫으면 주소에서도 뗀다. 남겨 두면 새로고침하거나 뒤로 올 때마다
    // 창이 다시 열린다. history를 직접 고쳐도 Next 라우터가 따라온다.
    if (newEventRequested) window.history.replaceState(null, "", pathname);
  }

  // 격자에서 숨긴 열. 공간축과 인물축이 서로 독립적으로 기억되도록 나눠 둔다.
  const [hiddenPlaceIds, setHiddenPlaceIds] = useState<Set<string>>(new Set());
  const [hiddenCharacterIds, setHiddenCharacterIds] = useState<Set<string>>(
    new Set(),
  );

  // 공간별/인물별만 격자(세로축=시간, 가로축=공간·인물)로 그린다.
  // 전체는 축 없는 카드 목록, 기간별은 기간으로 묶은 목록이다.
  const gridAxis =
    viewMode === "place" || viewMode === "character" ? viewMode : null;

  const lanes = gridAxis
    ? computeLanes(gridAxis, places ?? [], characters ?? [])
    : [];
  const hiddenLaneIds =
    gridAxis === "place" ? hiddenPlaceIds : hiddenCharacterIds;
  const setHiddenLaneIds =
    gridAxis === "place" ? setHiddenPlaceIds : setHiddenCharacterIds;

  function handleReorder(eventId: number, toIndex: number) {
    const placement = placementForDrop(events ?? [], eventId, toIndex);
    // 제자리에 놓았으면 서버를 부르지 않는다.
    if (placement === null) return;
    reorderEvent.mutate({ eventId, placement });
  }

  /**
   * 격자에서는 행(=시간)만 순서에 관여한다. 어느 열에 놓았는지는 보지 않는다.
   * (자세한 이유는 placementForRowDrop 주석 참고)
   */
  function handleGridReorder(eventId: number, gapIndex: number) {
    if (!gridAxis) return;
    const placement = placementForRowDrop(
      gridRows(gridAxis),
      eventId,
      gapIndex,
    );
    if (placement === null) return;
    reorderEvent.mutate({ eventId, placement });
  }

  /**
   * 격자에서 펼친 행 안의 순서를 바꿨을 때. 같은 시각 안에서만 자리가 바뀐다.
   */
  function handleGridInRowReorder(
    rowIndex: number,
    eventId: number,
    toIndex: number,
  ) {
    if (!gridAxis) return;
    const placement = placementForInRowDrop(
      gridRows(gridAxis),
      rowIndex,
      eventId,
      toIndex,
      events ?? [],
    );
    if (placement === null) return;
    reorderEvent.mutate({ eventId, placement });
  }

  /**
   * 격자가 그린 것과 같은 행 구성을 다시 만든다. 격자가 넘겨주는 틈 번호와
   * 행 번호는 이 구성을 기준으로 한 값이라, 같은 것을 놓고 풀어야 맞는다.
   */
  function gridRows(axis: "place" | "character") {
    const visibleLaneIds = new Set(
      lanes.filter((l) => !hiddenLaneIds.has(l.id)).map((l) => l.id),
    );
    return buildGrid(events ?? [], axis, visibleLaneIds);
  }

  /**
   * 격자 머릿행을 끌어 열 순서를 바꿨을 때.
   *
   * 열 순서는 공간·인물 자체의 sort_key다. 목록 페이지에서 끄는 것과 같은
   * 값을 고치므로 두 화면의 순서가 늘 같이 움직인다.
   *
   * placementForDrop에는 **거르지 않은 전체 목록**을 넘긴다. 숨긴 열이 있으면
   * TimelineGrid가 아예 끌지 못하게 하므로 여기 도달하지 않는다.
   */
  function handleLaneReorder(entityId: number, toIndex: number) {
    if (gridAxis === "place") {
      const placement = placementForDrop(places ?? [], entityId, toIndex);
      if (placement === null) return;
      reorderPlace.mutate({ placeId: entityId, placement });
    } else if (gridAxis === "character") {
      const placement = placementForDrop(characters ?? [], entityId, toIndex);
      if (placement === null) return;
      reorderCharacter.mutate({ characterId: entityId, placement });
    }
  }

  function toggleLane(laneId: string) {
    setHiddenLaneIds((prev) => {
      const next = new Set(prev);
      if (next.has(laneId)) next.delete(laneId);
      else next.add(laneId);
      return next;
    });
  }

  return (
    // relative: 좁은 화면의 "새 사건" 단추를 이 안의 오른쪽 아래에 띄운다.
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/*
        컨트롤 바를 스크롤되는 그리드 위 레이어로 올린다. 그리드의 sticky
        머릿행이 z-20이라, 이 바 안의 LaneFilter 드롭다운이 같은 z-20이면
        DOM 순서상 뒤에 오는 머릿행에 가려진다(#24). 바 전체를 z-30 스태킹
        컨텍스트로 두면 드롭다운이 머릿행 위에 그려진다. (모달은 z-50이라 무관)
      */}
      <div className="relative z-30 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-2.5 md:px-8 md:pt-6 md:pb-5">
        {/*
          좁은 화면에서는 윗줄의 세계관 이름과 하단 메뉴가 어디인지 말해 주므로
          제목을 그리지 않는다. 화면 낭독기에는 남긴다.
        */}
        <h1 className="sr-only text-2xl font-bold text-zinc-900 md:not-sr-only md:mr-2 dark:text-zinc-50">
          타임라인
        </h1>
        <ViewToggle value={viewMode} onChange={setViewMode} />
        {gridAxis && (
          <LaneFilter
            lanes={lanes}
            counts={laneEventCounts(events ?? [], lanes, gridAxis)}
            hiddenLaneIds={hiddenLaneIds}
            onToggle={toggleLane}
            onShowAll={() => setHiddenLaneIds(new Set())}
            onHideAll={() => setHiddenLaneIds(new Set(lanes.map((l) => l.id)))}
            label={gridAxis === "place" ? "공간" : "인물"}
          />
        )}
        {/*
          머릿행의 title은 마우스를 올려야 보여 터치에서는 전달되지 않는다.
          왜 옮기기 버튼이 흐려졌는지 글로 남긴다.
        */}
        {gridAxis && hiddenLaneIds.size > 0 && (
          <p className="text-xs text-zinc-500">
            숨긴 열이 있어 열 순서를 바꿀 수 없습니다.
          </p>
        )}
        <button
          type="button"
          onClick={() => setModalEvent("new")}
          className="ml-auto hidden h-10 items-center rounded-lg bg-zinc-900 px-4 text-sm font-bold text-white hover:bg-zinc-700 md:inline-flex dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          + 새 사건
        </button>
      </div>

      {/*
        좁은 화면의 "새 사건". 윗줄은 보기 전환이 다 차지하므로 엄지가 닿는
        오른쪽 아래에 띄운다. 격자의 고정 머릿행(z-20)보다 위, 모달(z-50)보다
        아래다. 넓은 화면에서는 위의 단추가 대신한다.
      */}
      <button
        type="button"
        onClick={() => setModalEvent("new")}
        aria-label="새 사건"
        className="absolute right-4 bottom-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg shadow-black/25 md:hidden dark:bg-zinc-50 dark:text-zinc-900"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <div className="flex-1 overflow-hidden">
        {eventsLoading ? (
          <p className="px-4 py-2 text-sm text-zinc-500 md:px-8">
            불러오는 중...
          </p>
        ) : events?.length === 0 ? (
          <p className="px-4 py-2 text-sm text-zinc-500 md:px-8">
            아직 등록된 사건이 없습니다. 공간·인물을 먼저 만든 뒤 사건을
            추가해보세요.
          </p>
        ) : viewMode === "era" ? (
          <EventEraGroups
            events={events ?? []}
            eras={eras ?? []}
            onSelectEvent={(id) =>
              setModalEvent(events?.find((e) => e.id === id) ?? null)
            }
          />
        ) : gridAxis ? (
          <TimelineGrid
            events={events ?? []}
            lanes={lanes}
            axis={gridAxis}
            hiddenLaneIds={hiddenLaneIds}
            onSelectEvent={(id) =>
              setModalEvent(events?.find((e) => e.id === id) ?? null)
            }
            onReorder={handleGridReorder}
            onReorderLane={handleLaneReorder}
            isReorderingLane={reorderLane.isPending}
            laneReorderFailed={reorderLane.isError}
            onReorderInRow={handleGridInRowReorder}
            isReordering={reorderEvent.isPending}
            reorderFailed={reorderEvent.isError}
          />
        ) : (
          <EventCardList
            events={events ?? []}
            onSelectEvent={(id) =>
              setModalEvent(events?.find((e) => e.id === id) ?? null)
            }
            onReorder={handleReorder}
            isReordering={reorderEvent.isPending}
            reorderFailed={reorderEvent.isError}
          />
        )}
      </div>

      {shownModalEvent && (
        <EventFormModal
          worldId={worldId}
          event={shownModalEvent === "new" ? null : shownModalEvent}
          places={places ?? []}
          characters={characters ?? []}
          eras={eras ?? []}
          events={events ?? []}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
