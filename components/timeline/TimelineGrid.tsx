"use client";

import { useId, useState } from "react";

import { EntityChip } from "@/components/ui/EntityChip";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import type { EventItem } from "@/lib/api/types";
import { buildGrid, type GridRow } from "@/lib/timeline/grid";
import {
  type LaneLifespan,
  laneLifespans,
  layoutRow,
} from "@/lib/timeline/grid-layout";
import type { Lane } from "@/lib/timeline/lanes";

type TimelineGridProps = {
  events: EventItem[];
  lanes: Lane[];
  axis: "place" | "character";
  hiddenLaneIds: Set<string>;
  onSelectEvent: (eventId: number) => void;
  /** 행 사이 틈(0=첫 행 앞)으로 사건을 옮겼을 때 */
  onReorder: (eventId: number, gapIndex: number) => void;
  /**
   * 머릿행을 끌어 열 순서를 바꿨을 때. 끌던 항목을 제외한 전체 목록 기준의
   * 삽입 위치가 넘어온다.
   */
  onReorderLane: (entityId: number, toIndex: number) => void;
  /** 앞선 열 순서 변경을 저장하는 중. 그동안 옮기기 버튼이 잠긴다. */
  isReorderingLane: boolean;
  /** 마지막 열 순서 변경이 저장에 실패했는지 */
  laneReorderFailed: boolean;
  /**
   * 펼친 행 안에서 사건을 옮겼을 때. 옮기는 사건을 뺀 그 행의 목록 기준
   * 삽입 위치가 넘어온다.
   */
  onReorderInRow: (rowIndex: number, eventId: number, toIndex: number) => void;
  /** 앞선 사건 순서 변경을 저장하는 중. 그동안 옮기기 버튼이 잠긴다. */
  isReordering: boolean;
  /** 마지막 사건 순서 변경이 저장에 실패했는지 */
  reorderFailed: boolean;
};

/** 시간 라벨이 들어가는 왼쪽 고정 열 너비 */
const TIME_COL = "10rem";
/** 각 레인 열의 최소 너비 (좁아지면 가로 스크롤) */
const LANE_COL = "13rem";
/**
 * 카드에 바로 보여줄 공간·인물 칩 개수.
 *
 * 열이 좁아 다 펼치면 카드가 세로로 길어지고, 한 줄로 이으면 가로로
 * 넘친다. 넘치는 만큼은 "+N"으로 접어두고 눌러서 펼치게 한다.
 *
 * 3개였을 때는 이름이 조금만 길어도 13rem 열에서 두 줄로 넘어가 카드 높이가
 * 들쭉날쭉했다. 2개면 대개 한 줄에 들어간다.
 */
const CHIP_LIMIT = 2;
/**
 * 위에 고정된 머릿행이 가리는 높이(어림값).
 *
 * 포커스를 따라 스크롤할 때 이만큼 여유를 둔다. 없으면 위로 옮긴 카드의
 * 버튼이 머릿행 밑에 깔린 채 포커스를 갖는다.
 */
const HEADER_SCROLL_PADDING = "3rem";

/**
 * 세로축=시간(위→아래), 가로축=인물/공간 격자.
 *
 * vis-timeline은 시간축이 가로로 고정이라 이 배치를 만들 수 없어 CSS Grid로
 * 직접 그린다. 같은 작중 시각의 사건은 한 행에 묶여 가로로 나란히 보인다.
 *
 * 한 사건이 여러 열에 걸치면 **카드 한 장이 그 구간을 가로지른다.** 전에는
 * 열마다 복제돼 같은 제목이 여러 번 읽혔고, 둘이 같은 자리에 있었다는 사실이
 * 화면에 남지 않았다. 가로지르느라 가운데 열을 덮는 문제는 행을 단으로 나눠
 * 푼다(lib/timeline/grid-layout.ts).
 *
 * 단은 겹침을 푸는 장치라 순서를 말해주지 않는다. 같은 시각 안의 순서를
 * 보거나 바꾸려면 시각 칸의 단추로 그 행만 펼친다(#50).
 */
export function TimelineGrid({
  events,
  lanes,
  axis,
  hiddenLaneIds,
  onSelectEvent,
  onReorder,
  onReorderLane,
  isReorderingLane,
  laneReorderFailed,
  onReorderInRow,
  isReordering,
  reorderFailed,
}: TimelineGridProps) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  /** 삽입선을 그릴 행 사이 틈. 0이면 첫 행 앞, rows.length면 마지막 행 뒤. */
  const [dropGap, setDropGap] = useState<number | null>(null);
  /** 딸린 공간·인물 칩을 모두 펼쳐 둔 사건들 */
  const [expandedChipIds, setExpandedChipIds] = useState<Set<number>>(
    () => new Set(),
  );

  /**
   * 순서를 보려고 펼쳐 둔 행에 속한 사건들.
   *
   * 평소에는 조밀하게 두고 필요한 행만 펼친다. 늘 펼쳐 두면 같은 시각의 일이
   * 가로로 나란히 보이는 격자의 장점이 사라진다.
   *
   * 행이 아니라 사건 id로 들고 있는다. 행은 화면에 보이는 사건으로 그때그때
   * 다시 묶인다(열 필터, 공간별↔인물별). 행 번호나 시각 라벨에 걸어 두면
   * 행 구성이 바뀔 때 펼침이 엉뚱한 행으로 옮겨 간다. 펼쳐 둔 사건이 하나라도
   * 들어 있는 행을 펼친 행으로 본다.
   */
  const [expandedEventIds, setExpandedEventIds] = useState<Set<number>>(
    () => new Set(),
  );
  /**
   * 마지막 순서 변경이 행 안에서 옮긴 것이었다면 그 사건.
   *
   * 저장 실패는 격자 전체가 하나의 상태로 받는다. 그대로 넘기면 펼쳐 둔 모든
   * 행이 "되돌렸습니다"를 읽고, 행 사이로 끈 것이 실패해도 상관없는 행이
   * 읽는다. 옮긴 사건이 들어 있는 행에만 실패를 알린다.
   */
  const [lastInRowMovedId, setLastInRowMovedId] = useState<number | null>(null);

  function toggleRow(row: GridRow, isExpanded: boolean) {
    setExpandedEventIds((prev) => {
      const next = new Set(prev);
      for (const event of row.events) {
        if (isExpanded) next.delete(event.id);
        else next.add(event.id);
      }
      return next;
    });
  }

  function toggleChips(eventId: number) {
    setExpandedChipIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(eventId)) next.add(eventId);
      return next;
    });
  }

  const visibleLanes = lanes.filter((l) => !hiddenLaneIds.has(l.id));
  const visibleLaneIds = new Set(visibleLanes.map((l) => l.id));
  const rows = buildGrid(events, axis, visibleLaneIds);

  /**
   * 필터로 숨긴 열이 하나라도 있으면 머릿행을 끌 수 없다.
   *
   * 보이는 것만 놓고 순서를 바꾸면 숨은 열 사이 어디에 놓였는지 알 수 없어,
   * 놓은 자리와 실제 결과가 어긋난다. 목록 페이지가 검색 중에 끌기를 끄는
   * 것과 같은 이유다.
   */
  const canReorderLanes = hiddenLaneIds.size === 0;
  const laneDrag = useDragReorder(
    visibleLanes.map((l) => l.entityId),
    onReorderLane,
    {
      axis: "horizontal",
      enabled: canReorderLanes,
      busy: isReorderingLane,
      failed: laneReorderFailed,
      labelOf: (id) => visibleLanes.find((l) => l.entityId === id)?.label ?? "",
    },
  );

  if (visibleLanes.length === 0) {
    return (
      <p className="p-6 text-sm text-zinc-500">
        표시할 열이 없습니다. 필터에서 {axis === "place" ? "공간" : "인물"}을
        하나 이상 선택하세요.
      </p>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="p-6 text-sm text-zinc-500">
        선택한 열에 해당하는 사건이 없습니다.
      </p>
    );
  }

  const laneIds = visibleLanes.map((l) => l.id);
  const gridTemplateColumns = `${TIME_COL} repeat(${visibleLanes.length}, minmax(${LANE_COL}, 1fr))`;
  /**
   * 열마다 첫 등장 ~ 마지막 등장 구간. 흐름선을 이 사이에만 긋는다.
   *
   * 인물별 격자에만 그린다. 선의 길이가 "이 인물이 언제부터 언제까지의
   * 인물인가"를 말해주기 때문이다. 공간은 그런 식으로 읽히지 않는다 —
   * 장소는 사건 사이에 사라지는 것이 아니라 그냥 안 쓰인 것뿐이다.
   */
  const lifespans: Map<string, LaneLifespan> =
    axis === "character" ? laneLifespans(rows, laneIds) : new Map();

  return (
    // 왼쪽에 고정된 시각 열과 위에 고정된 머릿행이 포커스된 버튼을 덮지
    // 않도록, 포커스를 따라 스크롤할 때 그만큼 여유를 둔다.
    <div
      className="h-full overflow-auto"
      style={{
        scrollPaddingLeft: TIME_COL,
        scrollPaddingTop: HEADER_SCROLL_PADDING,
      }}
    >
      <ReorderAnnouncer message={laneDrag.announcement} />
      <div className="min-w-max">
        {/*
          열 머리글: 세로 스크롤해도 계속 보이도록 고정.
          본문의 시각 열도 고정되므로(아래) 층위가 겹친다. 머리글이 z-30으로
          더 위에 있어야 세로로 스크롤할 때 시각 칸이 머리글을 덮지 않는다.
        */}
        <div
          className="sticky top-0 z-30 grid border-b border-zinc-200 bg-background dark:border-zinc-800"
          style={{ gridTemplateColumns }}
          {...laneDrag.containerProps}
        >
          {/* 좌상단 모서리: 가로·세로 양쪽으로 고정된다 */}
          <div className="sticky left-0 z-10 border-l-4 border-l-transparent border-r border-zinc-100 bg-background px-3 py-2 text-xs font-medium text-zinc-400 dark:border-zinc-800">
            기간
          </div>
          {visibleLanes.map((lane, index) => (
            <div
              key={lane.id}
              {...laneDrag.itemProps(lane.entityId, index)}
              title={
                canReorderLanes
                  ? "끌거나 화살표 버튼으로 순서를 바꿉니다"
                  : "필터로 숨긴 열이 있어 순서를 바꿀 수 없습니다"
              }
              className={`relative border-r border-zinc-100 px-3 py-2 dark:border-zinc-800 ${
                canReorderLanes ? "cursor-grab active:cursor-grabbing" : ""
              } ${laneDrag.draggingId === lane.entityId ? "opacity-40" : ""}`}
            >
              {/* 이 열 앞에 놓인다는 표시 */}
              {laneDrag.showLineAt(index) && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-0.5 bg-zinc-900 dark:bg-zinc-50"
                />
              )}
              {/* 마지막 열 뒤에 놓는 경우 */}
              {index === visibleLanes.length - 1 &&
                laneDrag.showLineAt(index + 1) && (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 right-0 w-0.5 bg-zinc-900 dark:bg-zinc-50"
                  />
                )}
              <span className="flex items-center gap-1.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: lane.color }}
                />
                <span className="min-w-0 flex-1 truncate">{lane.label}</span>
                <ReorderButtons
                  drag={laneDrag}
                  id={lane.entityId}
                  label={lane.label}
                  axis="horizontal"
                />
              </span>
            </div>
          ))}
        </div>

        {/* 시간 행 */}
        {rows.map((row, rowIndex) => {
          // 사건이 하나로 줄면 펼칠 것이 없다. 단추도 사라지므로 접힌 것으로 본다.
          const isExpanded =
            row.events.length > 1 &&
            row.events.some((e) => expandedEventIds.has(e.id));

          return (
            <GridRowView
              key={`${row.key}-${rowIndex}`}
              row={row}
              rowIndex={rowIndex}
              isLastRow={rowIndex === rows.length - 1}
              axis={axis}
              visibleLanes={visibleLanes}
              gridTemplateColumns={gridTemplateColumns}
              lifespans={lifespans}
              isExpanded={isExpanded}
              onToggleExpand={() => toggleRow(row, isExpanded)}
              draggingId={draggingId}
              dropGap={dropGap}
              setDraggingId={setDraggingId}
              setDropGap={setDropGap}
              onReorder={(eventId, gapIndex) => {
                setLastInRowMovedId(null);
                onReorder(eventId, gapIndex);
              }}
              onReorderInRow={(index, eventId, toIndex) => {
                setLastInRowMovedId(eventId);
                onReorderInRow(index, eventId, toIndex);
              }}
              isReordering={isReordering}
              reorderFailed={
                reorderFailed &&
                row.events.some((e) => e.id === lastInRowMovedId)
              }
              expandedChipIds={expandedChipIds}
              onToggleChips={toggleChips}
              onSelectEvent={onSelectEvent}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * 격자의 시간 행 하나.
 *
 * 평소에는 가로로 겹치는 사건만 아래 단으로 내려 조밀하게 그린다. 펼치면 한
 * 사건이 한 단을 차지해 작중 순서대로 위에서 아래로 늘어서고, 그 안에서
 * 끌거나 버튼으로 순서를 바꿀 수 있다.
 *
 * 행마다 컴포넌트를 따로 두는 것은 행 안 순서 변경(useDragReorder)이 행마다
 * 제 상태를 가져야 하기 때문이다. 훅은 반복문 안에서 부를 수 없다.
 */
function GridRowView({
  row,
  rowIndex,
  isLastRow,
  axis,
  visibleLanes,
  gridTemplateColumns,
  lifespans,
  isExpanded,
  onToggleExpand,
  draggingId,
  dropGap,
  setDraggingId,
  setDropGap,
  onReorder,
  onReorderInRow,
  isReordering,
  reorderFailed,
  expandedChipIds,
  onToggleChips,
  onSelectEvent,
}: {
  row: GridRow;
  rowIndex: number;
  isLastRow: boolean;
  axis: "place" | "character";
  visibleLanes: Lane[];
  gridTemplateColumns: string;
  lifespans: Map<string, LaneLifespan>;
  /** 순서를 보려고 펼쳐 둔 행인가 */
  isExpanded: boolean;
  onToggleExpand: () => void;
  /** 행 사이로 끌고 있는 사건. 격자 전체가 함께 쓰는 상태다. */
  draggingId: number | null;
  dropGap: number | null;
  setDraggingId: (id: number | null) => void;
  setDropGap: (gap: number | null) => void;
  onReorder: TimelineGridProps["onReorder"];
  onReorderInRow: TimelineGridProps["onReorderInRow"];
  isReordering: boolean;
  reorderFailed: boolean;
  expandedChipIds: Set<number>;
  onToggleChips: (eventId: number) => void;
  onSelectEvent: (eventId: number) => void;
}) {
  const { placements, trackCount } = layoutRow(
    row,
    visibleLanes.map((l) => l.id),
    { stacked: isExpanded },
  );
  /** 시각 글자의 id. 펼침 단추가 어느 시각의 것인지 이걸로 가리킨다. */
  const timeId = useId();

  /**
   * 펼친 행 안의 순서 변경. 접혀 있으면 꺼진다.
   *
   * 격자 전체의 끌기(행 사이로 옮기기)와는 상태가 따로다. 펼친 행의 카드는
   * 이쪽 끌기만 시작하므로, 펼친 채로는 다른 행으로 옮길 수 없다. 둘을 한
   * 번에 받으면 "행 안의 이 자리"와 "행 사이의 이 틈"이 겹쳐, 놓은 자리와
   * 결과가 어긋난다.
   */
  const inRow = useDragReorder(
    row.events.map((e) => e.id),
    (eventId, toIndex) => onReorderInRow(rowIndex, eventId, toIndex),
    {
      enabled: isExpanded,
      busy: isReordering,
      failed: reorderFailed,
      labelOf: (id) => row.events.find((e) => e.id === id)?.title ?? "",
    },
  );

  return (
    <div>
      {/* 이 행 앞에 놓인다는 표시 */}
      {draggingId !== null && dropGap === rowIndex && (
        <div className="h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
      )}

      <div
        className="grid border-b border-zinc-100 dark:border-zinc-800"
        style={{
          gridTemplateColumns,
          // 단 수만큼 줄을 만든다. 가로로 겹친 사건이 아래로 내려간다.
          gridTemplateRows: `repeat(${trackCount}, auto)`,
        }}
        onDragOver={(e) => {
          if (draggingId === null) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          // 행의 위/아래 절반 중 어디에 있는지로 삽입할 틈을 정한다.
          // 어느 열에 놓든 행 위치만 본다(가로 이동은 순서와 무관).
          const rect = e.currentTarget.getBoundingClientRect();
          const isBottomHalf = e.clientY > rect.top + rect.height / 2;
          setDropGap(isBottomHalf ? rowIndex + 1 : rowIndex);
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (draggingId !== null && dropGap !== null) {
            onReorder(draggingId, dropGap);
          }
          setDraggingId(null);
          setDropGap(null);
        }}
        {...inRow.containerProps}
      >
        {/*
          가로로 스크롤해도 지금 보는 사건이 언제 일인지 알 수 있도록
          고정. 배경색을 직접 줘야 한다. 없으면 밑을 지나가는 카드가
          글자에 겹쳐 보인다.

          왼쪽 색 띠는 이 행이 어느 상위 기간에 속하는지 나타낸다.
          기간이 없어도 띠 자리는 비워 두지 않고 투명하게 남긴다. 안
          그러면 기간이 있는 행과 글자 시작 위치가 4px 어긋난다.

          단이 여러 개여도 시각은 한 번만 쓰므로 세로로 전부 관통한다.

          펼친 행에서 끄는 동안에는 이 칸 위에서 놓아도 마지막으로 가리킨
          자리에 들어간다. 가로로 스크롤하면 이 칸이 놓을 자리 일부를 덮는데,
          삽입선이 보이는 채로 놓았다가 아무 일도 안 일어나면 안 된다.
        */}
        <div
          className="sticky left-0 z-20 border-l-4 border-r border-zinc-100 bg-background px-3 py-3 dark:border-zinc-800"
          style={{
            borderLeftColor: row.eraColor ?? "transparent",
            gridColumn: 1,
            gridRow: "1 / -1",
          }}
          {...inRow.gapProps}
        >
          {/*
            상위 기간과 하위 시각이 개행으로 나뉘어 들어온다.
            whitespace-pre-line이 없으면 HTML이 공백으로 뭉갠다.

            break-keep은 한국어가 단어 중간에서 갈라지는 것을 막는다.
            기본값으로는 "제3 성력, 알라그 시" / "대 :"처럼 끊긴다.
          */}
          <p
            id={row.events.length > 1 ? timeId : undefined}
            className="whitespace-pre-line break-keep text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            {row.displayTime}
          </p>

          {/*
            사건이 하나뿐이면 따질 순서가 없어 단추를 두지 않는다.
            이름은 펼치든 접든 같게 두고 상태는 aria-expanded로 알린다.
            행마다 이름이 같으므로 어느 시각의 단추인지는 시각 글자를 설명으로
            이어 붙여 알린다.
          */}
          {row.events.length > 1 && (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={isExpanded}
              aria-describedby={timeId}
              title="같은 시각 안의 순서를 보고 바꿉니다"
              className="-ml-1.5 mt-1 flex min-h-6 items-center gap-1 rounded px-1.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <span aria-hidden>{isExpanded ? "▾" : "▸"}</span>
              사건 순서 · {row.events.length}개
            </button>
          )}
        </div>

        {/*
          열 배경. 구분선과 흐름선만 그리고 카드는 그 위에 따로 놓는다.
          카드가 여러 열을 가로지르므로 칸 안에 넣을 수 없기 때문이다.
        */}
        {visibleLanes.map((lane, laneIndex) => (
          <LaneBackground
            key={`bg-${lane.id}`}
            color={lane.color}
            column={laneIndex + 2}
            trackCount={trackCount}
            lifespan={lifespans.get(lane.id)}
            rowIndex={rowIndex}
          />
        ))}

        {/*
          펼친 행에서 끌어 놓을 자리. 단마다 행 전체 폭으로 깐다.

          카드는 자기가 걸친 열만 차지한다. 놓을 자리를 카드에만 두면 다른 열에
          있는 카드 위아래로는 놓을 수 없다. 어느 열 위에서 놓든 그 단의
          자리로 받는다.
        */}
        {isExpanded &&
          placements.map((placement, index) => {
            const item = inRow.itemProps(placement.event.id, index);
            return (
              <div
                key={`slot-${placement.event.id}`}
                className="relative"
                style={{ gridColumn: "2 / -1", gridRow: placement.track + 1 }}
                onDragOver={item.onDragOver}
                onDrop={item.onDrop}
              >
                {inRow.showLineAt(index) && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-0.5 bg-zinc-900 dark:bg-zinc-50"
                  />
                )}
                {index === placements.length - 1 &&
                  inRow.showLineAt(index + 1) && (
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-zinc-900 dark:bg-zinc-50"
                    />
                  )}
              </div>
            );
          })}

        {/* 사건 카드 */}
        {placements.map((placement, index) => {
          const eventId = placement.event.id;
          // 펼친 행의 카드는 행 안 끌기를, 접힌 행의 카드는 행 사이 끌기를 시작한다.
          const item = isExpanded ? inRow.itemProps(eventId, index) : null;

          const card = (
            <EventCard
              event={placement.event}
              axis={axis}
              segments={visibleLanes
                .slice(placement.startLane, placement.endLane + 1)
                .map((lane, offset) =>
                  placement.laneIndexes.includes(placement.startLane + offset)
                    ? lane.color
                    : null,
                )}
              eraColor={row.eraColor}
              isDragging={(item ? inRow.draggingId : draggingId) === eventId}
              isExpanded={expandedChipIds.has(eventId)}
              onToggleChips={() => onToggleChips(eventId)}
              onOpen={() => onSelectEvent(eventId)}
              onDragStart={
                item
                  ? item.onDragStart
                  : (e) => {
                      setDraggingId(eventId);
                      e.dataTransfer.effectAllowed = "move";
                      // Firefox는 데이터가 있어야 드래그를 시작한다.
                      e.dataTransfer.setData("text/plain", String(eventId));
                    }
              }
              onDragEnd={
                item
                  ? item.onDragEnd
                  : () => {
                      setDraggingId(null);
                      setDropGap(null);
                    }
              }
            />
          );

          return (
            <div
              key={eventId}
              className={
                isExpanded
                  ? "relative z-10 flex items-stretch gap-1 px-2 py-2"
                  : "relative z-10 px-2 py-2"
              }
              style={{
                // 격자 열 번호는 1부터고 1번은 시각 열이라 +2.
                gridColumn: `${placement.startLane + 2} / ${
                  placement.endLane + 3
                }`,
                gridRow: placement.track + 1,
              }}
              onDragOver={item?.onDragOver}
              onDrop={item?.onDrop}
            >
              {isExpanded ? (
                <>
                  {/* 단 번호가 곧 작중 순서다. 숫자로도 적어 둔다. */}
                  <span className="flex w-5 shrink-0 items-center justify-center text-xs font-medium tabular-nums text-zinc-500">
                    {/* 숫자와 "번째"가 따로 읽히지 않게 낭독용 글자를 한 덩어리로 둔다. */}
                    <span aria-hidden>{index + 1}</span>
                    <span className="sr-only">{index + 1}번째</span>
                  </span>
                  <div className="min-w-0 flex-1">{card}</div>
                  {/*
                    카드 안이 아니라 옆에 둔다. 카드는 끌 수 있는 요소라 그 안에
                    버튼을 넣으면 터치에서 누르기와 끌기가 부딪힌다.
                  */}
                  <ReorderButtons
                    drag={inRow}
                    id={eventId}
                    label={placement.event.title}
                    layout="column"
                  />
                </>
              ) : (
                card
              )}
            </div>
          );
        })}
      </div>

      {/* 펼칠 때 함께 생겨, 옮긴 결과가 들어오는 순간에는 이미 화면에 있다. */}
      {isExpanded && <ReorderAnnouncer message={inRow.announcement} />}

      {/* 마지막 행 뒤에 놓는 경우 */}
      {draggingId !== null && isLastRow && dropGap === rowIndex + 1 && (
        <div className="h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
      )}
    </div>
  );
}

/**
 * 한 열의 배경. 오른쪽 구분선과 흐름선을 그린다.
 *
 * 흐름선은 그 인물·공간이 처음 나오는 행에서 시작해 마지막 행에서 끝난다.
 * 격자 전체 높이로 그으면 선의 길이가 아무것도 말해주지 않아, 고대에만 있는
 * 인물과 끝까지 가는 인물이 똑같아 보인다. 시작과 끝에는 점을 찍는다.
 */
function LaneBackground({
  color,
  column,
  trackCount,
  lifespan,
  rowIndex,
}: {
  color: string;
  column: number;
  trackCount: number;
  lifespan: { first: number; last: number } | undefined;
  rowIndex: number;
}) {
  const inside =
    lifespan !== undefined &&
    rowIndex >= lifespan.first &&
    rowIndex <= lifespan.last;
  const isFirst = lifespan?.first === rowIndex;
  const isLast = lifespan?.last === rowIndex;

  return (
    <div
      className="relative border-r border-zinc-100 dark:border-zinc-800"
      style={{ gridColumn: column, gridRow: `1 / ${trackCount + 1}` }}
    >
      {inside && (
        <>
          <span
            aria-hidden
            className="absolute left-1/2 w-0.5 -translate-x-1/2 opacity-40"
            style={{
              backgroundColor: color,
              // 첫 행은 중간에서 시작하고 마지막 행은 중간에서 끝난다.
              top: isFirst ? "50%" : 0,
              bottom: isLast ? "50%" : 0,
            }}
          />
          {(isFirst || isLast) && (
            <span
              aria-hidden
              className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ backgroundColor: color }}
            />
          )}
        </>
      )}
    </div>
  );
}

/**
 * 격자에 놓이는 사건 카드.
 *
 * 카드 전체가 <button>이면 "+N"을 안에 넣을 수 없다(버튼 중첩). 카드는
 * 끌기만 맡는 <div>로 두고, 제목과 "+N"을 각각 버튼으로 둔다.
 */
function EventCard({
  event,
  axis,
  segments,
  eraColor,
  isDragging,
  isExpanded,
  onToggleChips,
  onOpen,
  onDragStart,
  onDragEnd,
}: {
  event: EventItem;
  axis: "place" | "character";
  /**
   * 상단 띠를 열별로 나눈 색. 카드가 덮는 열 수만큼 있고, 참여하지 않는
   * 열은 null이다. 여러 열을 가로지르는 카드가 가운데 낀 열까지 참여한다고
   * 오해받지 않게 한다.
   */
  segments: (string | null)[];
  /** 이 사건이 속한 상위 기간의 색. 기간이 없으면 null. */
  eraColor: string | null;
  isDragging: boolean;
  isExpanded: boolean;
  onToggleChips: () => void;
  onOpen: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}) {
  // 격자의 축이 아닌 쪽을 곁들여 맥락을 준다.
  // 공간별 격자에는 인물을, 인물별 격자에는 공간을 보여준다.
  const related: { id: number; name: string; color: string }[] =
    axis === "place" ? event.characters : event.places;
  const hiddenCount = Math.max(0, related.length - CHIP_LIMIT);
  const shown = isExpanded ? related : related.slice(0, CHIP_LIMIT);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`cursor-grab overflow-hidden rounded border-l-4 bg-zinc-50 transition-colors hover:bg-zinc-100 active:cursor-grabbing dark:bg-zinc-900 dark:hover:bg-zinc-800 ${
        isDragging ? "opacity-40" : ""
      }`}
      // 좌측 띠는 이 행의 상위 기간(시간열) 색.
      style={{ borderLeftColor: eraColor ?? "transparent" }}
    >
      {/*
        상단 띠: 카드가 덮는 열마다 한 칸씩, 참여하는 열에만 색이 있다.
        참여하지 않는 구간을 완전히 비우면 띠가 끊겨 별개의 막대로 보이므로,
        바탕에 옅은 회색을 깔아 한 장이라는 것이 읽히게 한다.
      */}
      <div aria-hidden className="flex h-1 w-full bg-zinc-200 dark:bg-zinc-700">
        {segments.map((segment, index) => (
          <span
            key={index}
            className="flex-1"
            style={{ backgroundColor: segment ?? "transparent" }}
          />
        ))}
      </div>

      <div className="px-2 py-1.5">
        <button
          type="button"
          onClick={onOpen}
          className="block w-full text-left text-sm font-medium text-zinc-900 dark:text-zinc-50"
        >
          {event.title}
        </button>

        {related.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {/* 공간별 격자의 카드에는 인물이, 인물별 격자에는 공간이 딸린다 */}
            {shown.map((entity) =>
              axis === "place" ? (
                <EntityChip
                  key={entity.id}
                  kind="character"
                  name={entity.name}
                  color={entity.color}
                />
              ) : (
                <EntityChip key={entity.id} kind="place" name={entity.name} />
              ),
            )}

            {/*
              접힌 개수가 0이면 버튼을 아예 두지 않는다. 펼쳐 둔 사이에 딸린
              항목이 줄어 0이 될 수 있는데, 그때 "-0"이 남으면 안 된다. 버튼이
              사라져도 칩은 모두 보이는 상태라 갇히지 않는다.
            */}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={onToggleChips}
                aria-expanded={isExpanded}
                // 글자는 "+3"/"-3"처럼 부호와 개수만 둔다. 카드가 좁아 "접기"가
                // 들어가면 칩 한 개 자리를 잡아먹는다. 개수를 붙여 두면 접힌 뒤
                // 무엇이 몇 개 숨는지 미리 알 수 있다.
                // 부호만으로는 뜻이 좁으니 화면 낭독기에는 이름을 따로 준다.
                aria-label={
                  isExpanded
                    ? `${hiddenCount}개 접기`
                    : `${hiddenCount}개 더 보기`
                }
                className="shrink-0 rounded-full border border-dashed border-zinc-300 px-2 py-0.5 text-xs text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:hover:border-zinc-500 dark:hover:text-zinc-300"
              >
                {isExpanded ? `-${hiddenCount}` : `+${hiddenCount}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
