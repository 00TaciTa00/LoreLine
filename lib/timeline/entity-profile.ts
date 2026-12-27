import type { Character, Era, EventItem, Place } from "@/lib/api/types";

/** 공간·인물 페이지가 다루는 것 */
export type EntityKind = "place" | "character";

/** 무엇이 몇 번 나왔는지 */
export type Tally<T> = { item: T; count: number };

/** 공간 하나 또는 인물 하나를 사건으로 요약한 것 */
export type EntityProfile = {
  /** 등장한 사건. 작중 순서대로. */
  events: EventItem[];
  /** 첫 사건의 시점 라벨. 사건이 없으면 null. */
  firstLabel: string | null;
  /** 마지막 사건의 시점 라벨. 사건이 없으면 null. */
  lastLabel: string | null;
  /**
   * 그 사건들에 나온 인물. 공간이면 "이곳에 온 인물", 인물이면 "함께 등장한
   * 인물"이다(자기 자신은 뺀다).
   */
  characters: Tally<Character>[];
  /**
   * 그 사건들의 공간. 인물이면 "머문 공간"이다. 공간이면 한 사건에 같이 걸린
   * 다른 공간만 남는다(자기 자신은 뺀다).
   */
  places: Tally<Place>[];
  /** 그 사건들의 기간. 기간이 없는 사건은 세지 않는다. */
  eras: Tally<Era>[];
};

/** 이 사건에 그 공간(인물)이 등장하는지 */
export function appearsIn(
  event: EventItem,
  kind: EntityKind,
  id: number,
): boolean {
  const list = kind === "place" ? event.places : event.characters;
  return list.some((item) => item.id === id);
}

/**
 * 타임라인의 사건마다 그 공간(인물)이 등장했는지.
 *
 * 목록의 눈금 막대에 쓴다. 등장한 사건만 모으지 않고 전체 길이를 지키는
 * 이유: 막대는 "연표의 어디쯤에 나왔는가"를 보이는 것이라, 빈 자리가 있어야
 * 위치가 읽힌다.
 *
 * @param events sort_key 오름차순 사건 목록
 */
export function presenceTicks(
  events: EventItem[],
  kind: EntityKind,
  id: number,
): boolean[] {
  return events.map((event) => appearsIn(event, kind, id));
}

/**
 * 많이 나온 순서로 센다. 수가 같으면 먼저 나온 것이 앞이다
 * (Array.prototype.sort는 순서를 지킨다).
 */
function tally<T extends { id: number }>(items: T[]): Tally<T>[] {
  const byId = new Map<number, Tally<T>>();
  for (const item of items) {
    const found = byId.get(item.id);
    if (found) found.count += 1;
    else byId.set(item.id, { item, count: 1 });
  }
  return [...byId.values()].sort((a, b) => b.count - a.count);
}

/**
 * 공간 하나 또는 인물 하나의 상세 화면에 적을 것을 사건 목록에서 뽑는다.
 *
 * 항목 상세 API를 따로 부르지 않고 이미 받아 둔 사건 목록으로 계산한다.
 * 상세 API가 주는 사건에는 공간·인물 관계가 빠져 있어, 누가 함께 나왔는지를
 * 알 수 없다.
 *
 * @param events sort_key 오름차순 사건 목록
 */
export function buildEntityProfile(
  events: EventItem[],
  kind: EntityKind,
  id: number,
): EntityProfile {
  const mine = events.filter((event) => appearsIn(event, kind, id));

  const isSelf = (otherKind: EntityKind, otherId: number) =>
    otherKind === kind && otherId === id;

  return {
    events: mine,
    firstLabel: mine[0]?.displayTime ?? null,
    lastLabel: mine[mine.length - 1]?.displayTime ?? null,
    characters: tally(
      mine
        .flatMap((e) => e.characters)
        .filter((c) => !isSelf("character", c.id)),
    ),
    places: tally(
      mine.flatMap((e) => e.places).filter((p) => !isSelf("place", p.id)),
    ),
    eras: tally(mine.flatMap((e) => (e.era ? [e.era] : []))),
  };
}
