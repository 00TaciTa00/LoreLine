import { describe, expect, it } from "vitest";

import type { Character, EventItem } from "@/lib/api/types";

import { buildFlow } from "./flow";

function character(id: number, name: string): Character {
  return {
    id,
    worldId: 1,
    name,
    description: null,
    color: "#000",
    sortKey: String(id * 1000),
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
  };
}

function ev(id: number, characters: Character[]): EventItem {
  return {
    id,
    worldId: 1,
    timelineId: 1,
    title: `사건 ${id}`,
    description: null,
    era: null,
    displayTime: "t",
    sortKey: String(id * 1000),
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    places: [],
    characters,
  };
}

const eirin = character(1, "에이린");
const kasl = character(2, "카슬");
const isra = character(3, "여왕 이스라");
const rune = character(4, "방랑자 룬");
const cast = [eirin, kasl, isra, rune];

describe("buildFlow", () => {
  it("인물마다 줄 하나를 받은 순서대로 만든다", () => {
    const flow = buildFlow([], [isra, eirin, kasl]);

    expect(flow.lanes.map((lane) => lane.character.name)).toEqual([
      "여왕 이스라",
      "에이린",
      "카슬",
    ]);
  });

  it("사건마다 칸 하나를 작중 순서대로 만든다", () => {
    const flow = buildFlow(
      [ev(7, [eirin]), ev(3, [kasl]), ev(9, [eirin])],
      cast,
    );

    expect(flow.events.map((e) => [e.event.id, e.slot])).toEqual([
      [7, 0],
      [3, 1],
      [9, 2],
    ]);
  });

  it("줄에는 그 인물이 등장한 칸 번호가 순서대로 들어 있다", () => {
    const flow = buildFlow(
      [ev(1, [rune]), ev(2, [eirin, kasl]), ev(3, [kasl]), ev(4, [rune])],
      cast,
    );
    const slotsOf = (name: string) =>
      flow.lanes.find((lane) => lane.character.name === name)!.slots;

    expect(slotsOf("에이린")).toEqual([1]);
    expect(slotsOf("카슬")).toEqual([1, 2]);
    expect(slotsOf("방랑자 룬")).toEqual([0, 3]);
  });

  it("한 번도 등장하지 않은 인물의 줄도 남긴다", () => {
    // 만들어 둔 인물이 화면에서 사라지면 안 된다. 격자가 빈 열을 남기는 것과 같다.
    const flow = buildFlow([ev(1, [eirin])], cast);

    expect(flow.lanes).toHaveLength(4);
    expect(flow.lanes[2].slots).toEqual([]);
  });

  it("사건에는 등장 인물의 줄 번호가 위에서 아래 순서로 들어 있다", () => {
    // 사건에 인물이 적힌 순서와 상관없이 줄 순서를 따른다. 세로선을 맨 위
    // 줄에서 맨 아래 줄까지 긋고, 이름을 맨 위 줄 위에 적기 때문이다.
    const flow = buildFlow([ev(1, [rune, eirin, isra])], cast);

    expect(flow.events[0].lanes).toEqual([0, 2, 3]);
  });

  it("줄 순서는 사건이 아니라 받은 인물 순서를 따른다", () => {
    const flow = buildFlow([ev(1, [eirin, rune])], [rune, kasl, eirin]);

    expect(flow.events[0].lanes).toEqual([0, 2]);
  });

  it("인물 목록에 없는 인물은 줄도 점도 만들지 않는다", () => {
    // 지워진 인물. 그릴 줄이 없다.
    const ghost = character(99, "지워진 사람");
    const flow = buildFlow([ev(1, [ghost, kasl])], cast);

    expect(flow.lanes.map((lane) => lane.character.id)).toEqual([1, 2, 3, 4]);
    expect(flow.events[0].lanes).toEqual([1]);
  });

  it("아는 인물이 하나도 없는 사건도 칸은 차지한다", () => {
    // 칸을 빼면 뒤 사건이 앞으로 당겨져, 다른 보기와 순서가 어긋나 보인다.
    const ghost = character(99, "지워진 사람");
    const flow = buildFlow([ev(1, [ghost]), ev(2, [eirin])], cast);

    expect(flow.events[0]).toMatchObject({ slot: 0, lanes: [] });
    expect(flow.events[1]).toMatchObject({ slot: 1, lanes: [0] });
    expect(flow.lanes[0].slots).toEqual([1]);
  });

  it("사건도 인물도 없으면 빈 흐름이다", () => {
    expect(buildFlow([], [])).toEqual({ lanes: [], events: [] });
  });
});
