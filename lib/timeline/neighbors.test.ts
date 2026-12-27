import { describe, expect, it } from "vitest";

import type { EventItem } from "@/lib/api/types";

import { placementNeighbors } from "./neighbors";

function ev(id: number): EventItem {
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
    characters: [],
  };
}

const events = [ev(1), ev(2), ev(3), ev(4)];

/** 앞뒤 사건의 id만 본다. 없으면 null. */
function ids(
  eventId: number | null,
  placement: Parameters<typeof placementNeighbors>[2],
) {
  const { prev, next } = placementNeighbors(events, eventId, placement);
  return [prev?.id ?? null, next?.id ?? null];
}

describe("placementNeighbors", () => {
  describe("순서를 바꾸지 않을 때(placement 없음)", () => {
    it("지금 자리의 앞뒤 사건을 준다", () => {
      expect(ids(2, undefined)).toEqual([1, 3]);
    });

    it("맨 앞 사건은 앞이 없다", () => {
      expect(ids(1, undefined)).toEqual([null, 2]);
    });

    it("맨 뒤 사건은 뒤가 없다", () => {
      expect(ids(4, undefined)).toEqual([3, null]);
    });

    it("새 사건은 맨 뒤에 놓인다", () => {
      // 만들 때 자리를 고르지 않으면 서버가 맨 뒤에 놓는다.
      expect(ids(null, undefined)).toEqual([4, null]);
    });
  });

  describe("맨 앞으로", () => {
    it("앞은 없고 뒤는 지금의 첫 사건이다", () => {
      expect(ids(3, "first")).toEqual([null, 1]);
    });

    it("이미 맨 앞인 사건은 자기를 빼고 그다음 사건이 뒤에 온다", () => {
      // 자기 자신이 자기 뒤에 온다고 보여 주면 안 된다.
      expect(ids(1, "first")).toEqual([null, 2]);
    });
  });

  describe("맨 뒤로", () => {
    it("앞은 지금의 마지막 사건이고 뒤는 없다", () => {
      expect(ids(2, "end")).toEqual([4, null]);
    });

    it("이미 맨 뒤인 사건은 자기를 빼고 그 앞 사건이 앞에 온다", () => {
      expect(ids(4, "end")).toEqual([3, null]);
    });
  });

  describe("어떤 사건 다음으로", () => {
    it("그 사건이 앞, 그 사건의 다음 사건이 뒤에 온다", () => {
      expect(ids(4, 1)).toEqual([1, 2]);
    });

    it("옮기는 사건 자신은 건너뛴다", () => {
      // 2를 1 다음으로: 1 다음은 원래 2 자신이다. 뒤에 오는 것은 3이다.
      expect(ids(2, 1)).toEqual([1, 3]);
    });

    it("마지막 사건 다음이면 뒤가 없다", () => {
      expect(ids(1, 4)).toEqual([4, null]);
    });

    it("새 사건도 같은 방식으로 놓인다", () => {
      expect(ids(null, 2)).toEqual([2, 3]);
    });

    it("목록에 없는 사건을 가리키면 앞뒤를 알 수 없다", () => {
      // 다른 탭에서 그 사건을 지운 경우. 틀린 앞뒤를 보여 주느니 비운다.
      expect(ids(1, 999)).toEqual([null, null]);
    });
  });

  it("사건이 자기 하나뿐이면 앞뒤가 없다", () => {
    const only = [ev(1)];

    expect(placementNeighbors(only, 1, undefined)).toEqual({
      prev: null,
      next: null,
    });
    expect(placementNeighbors(only, 1, "first")).toEqual({
      prev: null,
      next: null,
    });
  });
});
