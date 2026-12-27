import type { Character, EventItem } from "@/lib/api/types";

/** 흐름 보기의 가로줄 하나. 인물 하나에 해당한다. */
export type FlowLane = {
  character: Character;
  /** 이 인물이 등장한 칸 번호. 오름차순. 한 번도 안 나왔으면 비어 있다. */
  slots: number[];
};

/** 흐름 보기의 세로칸 하나. 사건 하나에 해당한다. */
export type FlowEvent = {
  event: EventItem;
  /** 왼쪽에서 몇 번째 칸인지 (0부터) */
  slot: number;
  /** 등장 인물의 줄 번호. 위에서 아래 순서. 아는 인물이 없으면 비어 있다. */
  lanes: number[];
};

export type Flow = {
  lanes: FlowLane[];
  events: FlowEvent[];
};

/**
 * 흐름 보기에 그릴 줄과 칸을 정한다. 가로축은 사건 순서, 세로축은 인물이다.
 *
 * 위치를 픽셀이 아니라 번호(몇 번째 줄, 몇 번째 칸)로 준다. 칸 너비나 줄
 * 높이는 그리는 쪽의 일이다.
 *
 * 줄은 받은 인물 순서를 따르고, 한 번도 등장하지 않은 인물도 남긴다. 격자가
 * 빈 열을 지우지 않는 것과 같은 이유다. 목록에 없는 인물(지워진 인물)은 줄이
 * 없으므로 점도 찍지 않지만, 그런 인물만 나오는 사건도 칸은 차지한다. 칸을
 * 빼면 뒤 사건이 당겨져 다른 보기와 순서가 달라 보인다.
 *
 * @param events     sort_key 오름차순 사건 목록
 * @param characters 인물 탭 순서대로 정렬된 인물 목록
 */
export function buildFlow(events: EventItem[], characters: Character[]): Flow {
  const laneOf = new Map(characters.map((c, index) => [c.id, index]));
  const lanes: FlowLane[] = characters.map((character) => ({
    character,
    slots: [],
  }));

  const flowEvents: FlowEvent[] = events.map((event, slot) => {
    const eventLanes = event.characters
      .map((c) => laneOf.get(c.id))
      .filter((lane): lane is number => lane !== undefined)
      .sort((a, b) => a - b);

    for (const lane of eventLanes) lanes[lane].slots.push(slot);

    return { event, slot, lanes: eventLanes };
  });

  return { lanes, events: flowEvents };
}
