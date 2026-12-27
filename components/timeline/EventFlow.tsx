"use client";

import { useEffect, useRef } from "react";

import type { Character, EventItem } from "@/lib/api/types";
import { formatDisplayTime } from "@/lib/timeline/display-time";
import { buildEraRuns } from "@/lib/timeline/era-runs";
import { buildFlow } from "@/lib/timeline/flow";

type EventFlowProps = {
  /** 작중 시간순(sort_key)으로 정렬된 사건들 */
  events: EventItem[];
  /** 인물 탭 순서대로 정렬된 인물들 */
  characters: Character[];
  onSelectEvent: (eventId: number) => void;
  /** 옆 패널에서 고치고 있는 사건. 그 이름표를 표시한다. */
  selectedEventId: number | null;
};

// 그림의 치수(px). 위치를 전부 이 값으로 계산해 절대 좌표로 놓는다.
/** 사건 한 칸의 너비 */
const SLOT_WIDTH = 100;
/** 맨 위 머리 부분(기간 이름, 시점 라벨)의 높이 */
const HEAD_HEIGHT = 84;
/** 인물 한 줄의 높이 */
const LANE_HEIGHT = 86;
/** 줄의 위쪽 끝에서 선까지. 그 사이에 사건 이름표가 들어간다. */
const LINE_OFFSET = 60;
/** 점의 반지름(테두리 포함) */
const DOT_RADIUS = 10;

/** 칸의 가로 가운데 */
const slotCenter = (slot: number) => slot * SLOT_WIDTH + SLOT_WIDTH / 2;
/** 줄의 선이 지나는 높이 */
const laneY = (lane: number) => HEAD_HEIGHT + lane * LANE_HEIGHT + LINE_OFFSET;

/**
 * "흐름" 탭의 표시 형식. 가로축은 사건 순서, 세로축은 인물이다.
 *
 * 인물마다 가로줄이 하나 있고, 줄은 그 인물이 처음 나온 사건에서 마지막으로
 * 나온 사건까지 이어진다. 등장한 사건에 점을 찍고, 한 사건에 여럿이 나오면
 * 점들을 세로선으로 잇는다. 그래서 누가 언제 들어와 언제 나가는지, 어디서
 * 누구와 만나는지가 선으로 읽힌다.
 *
 * 인물별 격자와 보는 것이 다르다. 격자는 사건의 내용을 칸에 담아 읽는 표고,
 * 이쪽은 내용을 덜고 드나듦과 만남만 남긴 그림이다.
 *
 * 순서는 여기서 바꾸지 않는다. 전체 탭에서 바꾼다.
 */
export function EventFlow({
  events,
  characters,
  onSelectEvent,
  selectedEventId,
}: EventFlowProps) {
  const eventListRef = useRef<HTMLOListElement>(null);

  // 편집 패널이 열리면 그림이 좁아져, 방금 누른 사건이 패널 뒤로 밀려나기도
  // 한다. 고른 사건이 바뀔 때마다 그 이름표를 보이는 곳으로 데려온다.
  useEffect(() => {
    if (selectedEventId === null) return;
    eventListRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [selectedEventId]);

  if (characters.length === 0) {
    return (
      <p className="px-4 py-2 text-sm text-zinc-500 md:px-8 dark:text-zinc-400">
        아직 등록된 인물이 없습니다. 흐름은 인물마다 한 줄씩 그립니다.
      </p>
    );
  }

  const flow = buildFlow(events, characters);
  const eraRuns = buildEraRuns(events);

  // 인물이 없는 사건은 어느 줄에도 속하지 않는다. 맨 위 줄에 얹으면 그 인물의
  // 사건처럼 보이므로, 그런 사건이 있을 때만 맨 아래에 "인물 없음" 줄을 둔다.
  const looseLane = flow.lanes.length;
  const hasLooseEvents = flow.events.some((e) => e.lanes.length === 0);
  const laneCount = flow.lanes.length + (hasLooseEvents ? 1 : 0);

  const width = events.length * SLOT_WIDTH;
  const height = HEAD_HEIGHT + laneCount * LANE_HEIGHT + 10;

  return (
    // 가로세로 모두 이 안에서 스크롤한다. 좌우 여백을 여기에 주지 않는 이유:
    // 이름 칸을 왼쪽 끝에 붙여 두려면(sticky) 스크롤 상자의 가장자리가
    // 곧 화면의 가장자리여야 한다.
    <div className="h-full overflow-auto pb-24 md:pb-10">
      <div className="flex w-max" style={{ height }}>
        {/* 인물 이름. 가로로 스크롤해도 왼쪽에 남아, 어느 줄인지 잃지 않는다. */}
        <ul
          aria-label="인물"
          // 좁은 화면에서는 이름 칸을 줄여 사건 칸이 더 보이게 한다.
          className="sticky left-0 z-20 w-[124px] shrink-0 bg-white md:w-[162px] dark:bg-zinc-950"
          style={{ height }}
        >
          {flow.lanes.map((lane, index) => (
            <li
              key={lane.character.id}
              className="absolute right-2.5 left-4 flex items-center gap-2 text-sm font-bold text-zinc-900 md:left-8 dark:text-zinc-50"
              style={{
                top: laneY(index) - DOT_RADIUS,
                height: DOT_RADIUS * 2,
              }}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: lane.character.color }}
              />
              {/*
                긴 이름은 두 줄까지 줄바꿈한다. 띄어쓰기와 `/` 뒤에서만 끊긴다.
                띄어쓰기 없이 칸보다 긴 이름만 예외로 글자 사이에서 끊는다
                (break-words). 그러지 않으면 한 줄로 남아 "…"도 없이 잘린다.
              */}
              <span className="line-clamp-2 min-w-0 leading-tight break-keep break-words">
                {lane.character.name}
              </span>
            </li>
          ))}
          {hasLooseEvents && (
            <li
              className="absolute right-2.5 left-4 flex items-center gap-2 text-sm text-zinc-500 md:left-8 dark:text-zinc-400"
              style={{
                top: laneY(looseLane) - DOT_RADIUS,
                height: DOT_RADIUS * 2,
              }}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-zinc-400 dark:border-zinc-500"
              />
              <span className="truncate">인물 없음</span>
            </li>
          )}
        </ul>

        <div className="relative shrink-0" style={{ width, height }}>
          {/*
            같은 기간이 이어지는 구간의 배경 띠와 기간 이름. 이름은 띠 안에서
            왼쪽에 붙어 따라온다(sticky). 긴 기간을 가로로 밀어도 지금 어느
            기간인지 보인다. left 값은 이름 칸의 너비와 같아야 한다.
          */}
          {eraRuns.map((run, index) => (
            <div
              key={run.key}
              className={`absolute top-0 rounded-xl ${
                index % 2 === 0
                  ? "bg-slate-100 dark:bg-zinc-900"
                  : "bg-zinc-100/60 dark:bg-zinc-900/50"
              }`}
              style={{
                left: run.startIndex * SLOT_WIDTH + 3,
                width: run.events.length * SLOT_WIDTH - 6,
                height,
              }}
            >
              <p className="sticky left-[124px] w-max max-w-full truncate px-3.5 pt-3.5 text-[13px] font-bold text-zinc-700 md:left-[162px] dark:text-zinc-300">
                {run.name}
              </p>
            </div>
          ))}

          {/* 칸마다 시점 라벨 */}
          {flow.events.map(({ event, slot }) => (
            <p
              key={event.id}
              aria-hidden="true"
              className="absolute top-[46px] truncate text-center text-xs text-zinc-600 dark:text-zinc-400"
              style={{ left: slot * SLOT_WIDTH + 6, width: SLOT_WIDTH - 12 }}
            >
              {event.displayTime}
            </p>
          ))}

          {/* 인물의 줄: 처음 나온 사건부터 마지막 사건까지 */}
          {flow.lanes.map((lane, index) => {
            if (lane.slots.length === 0) return null;
            const from = slotCenter(lane.slots[0]);
            const to = slotCenter(lane.slots[lane.slots.length - 1]);

            return (
              <div
                key={lane.character.id}
                aria-hidden="true"
                className="absolute h-1 rounded-sm opacity-45"
                style={{
                  left: from,
                  width: to - from,
                  top: laneY(index) - 2,
                  backgroundColor: lane.character.color,
                }}
              />
            );
          })}

          {/* 한 사건에 여럿이 나오면 맨 위 점에서 맨 아래 점까지 잇는다 */}
          {flow.events.map(({ event, slot, lanes }) => {
            if (lanes.length < 2) return null;
            const top = laneY(lanes[0]);

            return (
              <div
                key={event.id}
                aria-hidden="true"
                className="absolute w-0.5 bg-zinc-400 dark:bg-zinc-500"
                style={{
                  left: slotCenter(slot) - 1,
                  top,
                  height: laneY(lanes[lanes.length - 1]) - top,
                }}
              />
            );
          })}

          {/* 등장한 자리의 점. 인물 없는 사건은 "인물 없음" 줄에 빈 점을 찍는다. */}
          {flow.events.map(({ event, slot, lanes }) =>
            lanes.length > 0 ? null : (
              <div
                key={event.id}
                aria-hidden="true"
                className="absolute box-content h-3.5 w-3.5 rounded-full border-[3px] border-white bg-white ring-1 ring-zinc-400 dark:border-zinc-900 dark:bg-zinc-900 dark:ring-zinc-500"
                style={{
                  left: slotCenter(slot) - DOT_RADIUS,
                  top: laneY(looseLane) - DOT_RADIUS,
                }}
              />
            ),
          )}
          {flow.events.flatMap(({ event, slot, lanes }) =>
            lanes.map((lane) => {
              const color = flow.lanes[lane].character.color;

              return (
                <div
                  key={`${event.id}-${lane}`}
                  aria-hidden="true"
                  className="absolute box-content h-3.5 w-3.5 rounded-full border-[3px] border-white dark:border-zinc-900"
                  style={{
                    left: slotCenter(slot) - DOT_RADIUS,
                    top: laneY(lane) - DOT_RADIUS,
                    backgroundColor: color,
                    boxShadow: `0 0 0 1px ${color}`,
                  }}
                />
              );
            }),
          )}

          {/*
            사건 이름표. 그 사건의 맨 위 점 바로 위에 놓는다. 아래 끝을 점
            위에 맞추고 위로 자라게 해서, 이름이 두 줄이 되어도 점을 덮지
            않는다. 그림에서 누를 수 있는 것은 이것뿐이다.
          */}
          <ol ref={eventListRef} aria-label="사건">
            {flow.events.map(({ event, slot, lanes }) => {
              const isSelected = event.id === selectedEventId;
              const placeNames = event.places.map((p) => p.name).join(", ");
              const characterNames = lanes
                .map((lane) => flow.lanes[lane].character.name)
                .join(", ");

              return (
                <li key={event.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(event.id)}
                    aria-current={isSelected ? "true" : undefined}
                    // 보이는 글자는 이름과 공간뿐이다. 그림으로만 전해지는
                    // 시점과 등장 인물을 낭독용 이름에 붙인다.
                    aria-label={[
                      event.title,
                      formatDisplayTime(event),
                      placeNames,
                      characterNames && `인물 ${characterNames}`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    className={`absolute z-10 -translate-y-full rounded-md px-1 py-0.5 text-center leading-[1.3] ${
                      isSelected
                        ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                        : "text-zinc-900 hover:bg-white dark:text-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                    style={{
                      left: slot * SLOT_WIDTH + 2,
                      width: SLOT_WIDTH - 4,
                      top: laneY(lanes[0] ?? looseLane) - DOT_RADIUS - 4,
                    }}
                  >
                    <span className="line-clamp-2 block text-[13px] font-bold break-keep">
                      {event.title}
                    </span>
                    <span
                      className={`block truncate text-[11px] ${
                        isSelected
                          ? "opacity-80"
                          : "text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      {placeNames}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* 오른쪽 여백. 마지막 칸이 화면 끝에 붙지 않게 한다. */}
        <div aria-hidden="true" className="w-4 shrink-0 md:w-8" />
      </div>
    </div>
  );
}
