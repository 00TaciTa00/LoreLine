import { describe, expect, it } from "vitest";

import type { Character, Era, EventItem, Place } from "@/lib/api/types";

import { appearsIn, buildEntityProfile, presenceTicks } from "./entity-profile";

const BASE = {
  worldId: 1,
  description: null,
  color: "#000",
  sortKey: "1000",
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
};

function place(id: number, name: string): Place {
  return { ...BASE, id, name };
}
function character(id: number, name: string): Character {
  return { ...BASE, id, name };
}
function era(id: number, name: string): Era {
  return { ...BASE, id, name };
}
function ev(
  id: number,
  displayTime: string,
  places: Place[],
  characters: Character[],
  eraOf: Era | null = null,
): EventItem {
  return {
    id,
    worldId: 1,
    timelineId: 1,
    title: `사건 ${id}`,
    description: null,
    era: eraOf,
    displayTime,
    sortKey: String(id * 1000),
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    places,
    characters,
  };
}

const palace = place(1, "왕궁");
const forest = place(2, "숲");
const harbor = place(3, "항구 마을");

const eirin = character(1, "에이린");
const kasl = character(2, "카슬");
const isra = character(3, "여왕 이스라");
const rune = character(4, "방랑자 룬");

const dawn = era(1, "대륙 여명기");
const empire = era(2, "제국 통치 기간");
const split = era(3, "분열의 시대");

/** 작중 순서대로 */
const events = [
  ev(1, "여명 1년", [forest], [rune], dawn),
  ev(2, "건국 원년", [palace], [kasl], empire),
  ev(3, "즉위 1년 봄", [palace], [eirin], empire),
  ev(4, "즉위 3년", [palace], [kasl], empire),
  ev(5, "즉위 12년", [harbor], [rune], empire),
  ev(6, "분열 원년", [palace], [eirin, kasl, isra], split),
];

describe("appearsIn", () => {
  it("사건의 공간에 있으면 그 공간이 등장한 것이다", () => {
    expect(appearsIn(events[1], "place", palace.id)).toBe(true);
    expect(appearsIn(events[1], "place", forest.id)).toBe(false);
  });

  it("사건의 인물에 있으면 그 인물이 등장한 것이다", () => {
    expect(appearsIn(events[5], "character", isra.id)).toBe(true);
    expect(appearsIn(events[5], "character", rune.id)).toBe(false);
  });

  it("공간과 인물의 id가 같아도 섞지 않는다", () => {
    // 왕궁(1)과 에이린(1)은 id가 같다. 사건 2에는 왕궁만 있다.
    expect(appearsIn(events[1], "place", 1)).toBe(true);
    expect(appearsIn(events[1], "character", 1)).toBe(false);
  });
});

describe("presenceTicks", () => {
  it("사건마다 하나씩, 작중 순서대로 등장 여부를 준다", () => {
    expect(presenceTicks(events, "place", palace.id)).toEqual([
      false,
      true,
      true,
      true,
      false,
      true,
    ]);
    expect(presenceTicks(events, "character", rune.id)).toEqual([
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
  });

  it("한 번도 등장하지 않아도 사건 수만큼 눈금이 있다", () => {
    const nowhere = place(99, "아무 데도 아닌 곳");

    expect(presenceTicks(events, "place", nowhere.id)).toEqual(
      events.map(() => false),
    );
  });

  it("사건이 없으면 눈금도 없다", () => {
    expect(presenceTicks([], "place", palace.id)).toEqual([]);
  });
});

describe("buildEntityProfile: 공간", () => {
  const profile = buildEntityProfile(events, "place", palace.id);

  it("그 공간의 사건만 작중 순서대로 모은다", () => {
    expect(profile.events.map((e) => e.id)).toEqual([2, 3, 4, 6]);
  });

  it("처음과 마지막은 첫 사건과 마지막 사건의 시점 라벨이다", () => {
    expect(profile.firstLabel).toBe("건국 원년");
    expect(profile.lastLabel).toBe("분열 원년");
  });

  it("이곳에 온 인물을 많이 온 순서로 센다", () => {
    expect(profile.characters).toEqual([
      { item: kasl, count: 3 },
      { item: eirin, count: 2 },
      { item: isra, count: 1 },
    ]);
  });

  it("기간별로 사건 수를 센다", () => {
    expect(profile.eras).toEqual([
      { item: empire, count: 3 },
      { item: split, count: 1 },
    ]);
  });

  it("자기 자신은 함께 나온 공간에 넣지 않는다", () => {
    expect(profile.places).toEqual([]);
  });

  it("한 사건에 공간이 둘이면 다른 공간을 함께 나온 공간으로 센다", () => {
    const both = buildEntityProfile(
      [ev(1, "a", [palace, forest], [eirin])],
      "place",
      palace.id,
    );

    expect(both.places).toEqual([{ item: forest, count: 1 }]);
  });
});

describe("buildEntityProfile: 인물", () => {
  const profile = buildEntityProfile(events, "character", kasl.id);

  it("그 인물이 등장한 사건만 작중 순서대로 모은다", () => {
    expect(profile.events.map((e) => e.id)).toEqual([2, 4, 6]);
  });

  it("함께 등장한 인물에 자기 자신은 넣지 않는다", () => {
    expect(profile.characters).toEqual([
      { item: eirin, count: 1 },
      { item: isra, count: 1 },
    ]);
  });

  it("머문 공간을 많이 머문 순서로 센다", () => {
    const runeProfile = buildEntityProfile(
      [
        ev(1, "a", [forest], [rune]),
        ev(2, "b", [harbor], [rune]),
        ev(3, "c", [harbor], [rune]),
      ],
      "character",
      rune.id,
    );

    expect(runeProfile.places).toEqual([
      { item: harbor, count: 2 },
      { item: forest, count: 1 },
    ]);
  });

  it("수가 같으면 먼저 나온 것이 앞이다", () => {
    const tied = buildEntityProfile(
      [ev(1, "a", [forest], [rune]), ev(2, "b", [harbor], [rune])],
      "character",
      rune.id,
    );

    expect(tied.places.map((t) => t.item.name)).toEqual(["숲", "항구 마을"]);
  });
});

describe("buildEntityProfile: 가장자리", () => {
  it("사건이 없는 항목은 빈 요약이다", () => {
    expect(buildEntityProfile(events, "place", 99)).toEqual({
      events: [],
      firstLabel: null,
      lastLabel: null,
      characters: [],
      places: [],
      eras: [],
    });
  });

  it("사건이 하나면 처음과 마지막이 같다", () => {
    const profile = buildEntityProfile(events, "place", forest.id);

    expect(profile.firstLabel).toBe("여명 1년");
    expect(profile.lastLabel).toBe("여명 1년");
  });

  it("기간이 없는 사건은 기간 집계에서 빠진다", () => {
    const profile = buildEntityProfile(
      [
        ev(1, "a", [palace], [eirin], null),
        ev(2, "b", [palace], [eirin], dawn),
      ],
      "place",
      palace.id,
    );

    expect(profile.events).toHaveLength(2);
    expect(profile.eras).toEqual([{ item: dawn, count: 1 }]);
  });
});
