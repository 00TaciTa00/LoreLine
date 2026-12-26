import { describe, expect, it } from "vitest";

import type { EventItem } from "@/lib/api/types";

import { buildGrid } from "./grid";
import { placementForInRowDrop, placementForRowDrop } from "./grid-reorder";
import { reorderById } from "./reorder";

function ev(
  id: number,
  title: string,
  displayTime: string,
  placeIds: number[],
): EventItem {
  return {
    id,
    worldId: 1,
    timelineId: 1,
    title,
    description: null,
    era: null,
    displayTime,
    sortKey: String(id * 1000),
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    places: placeIds.map((pid) => ({
      id: pid,
      worldId: 1,
      name: `공간${pid}`,
      description: null,
      color: "#000",
      sortKey: "1000",
      createdAt: "",
      updatedAt: "",
      deletedAt: null,
    })),
    characters: [],
  };
}

const VISIBLE = new Set(["place-1", "place-2"]);

/** A(1행) B(2행) C(3행) — 각각 다른 시각 */
const simple = [
  ev(1, "A", "1년", [1]),
  ev(2, "B", "2년", [2]),
  ev(3, "C", "3년", [1]),
];

describe("placementForRowDrop", () => {
  it("맨 위 틈으로 옮기면 first", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    expect(placementForRowDrop(rows, 3, 0)).toBe("first");
  });

  it("중간 틈으로 옮기면 그 앞 행의 마지막 사건 뒤로 간다", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    // C를 A와 B 사이(틈 1)로
    expect(placementForRowDrop(rows, 3, 1)).toBe(1);
  });

  it("맨 아래 틈으로 옮기면 마지막 사건 뒤로 간다", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    // A를 맨 뒤(틈 3)로
    expect(placementForRowDrop(rows, 1, 3)).toBe(3);
  });

  it("제자리에 놓으면 null", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    // B(2행)를 자기 앞 틈(1)에 놓기 = 제자리
    expect(placementForRowDrop(rows, 2, 1)).toBeNull();
    // B를 자기 뒤 틈(2)에 놓아도 제자리
    expect(placementForRowDrop(rows, 2, 2)).toBeNull();
  });

  it("격자에 없는 사건이면 null", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    expect(placementForRowDrop(rows, 999, 0)).toBeNull();
  });

  it("범위를 벗어난 틈은 양끝으로 보정한다", () => {
    const rows = buildGrid(simple, "place", VISIBLE);
    expect(placementForRowDrop(rows, 1, 999)).toBe(3);
    expect(placementForRowDrop(rows, 3, -5)).toBe("first");
  });

  describe("한 행에 사건이 여럿일 때", () => {
    // A,B는 같은 시각이라 한 행에 묶인다. C는 다음 행.
    const merged = [
      ev(1, "A", "1년", [1]),
      ev(2, "B", "1년", [2]),
      ev(3, "C", "2년", [1]),
    ];

    it("묶인 행 전체를 건너뛰어 옮긴다", () => {
      const rows = buildGrid(merged, "place", VISIBLE);
      expect(rows).toHaveLength(2);
      // A(첫 행)를 맨 뒤(틈 2)로 -> 마지막 사건 C 뒤
      expect(placementForRowDrop(rows, 1, 2)).toBe(3);
    });

    it("이미 그 행 바로 뒤에 있으면 제자리다", () => {
      const rows = buildGrid(merged, "place", VISIBLE);
      // C는 이미 첫 행(A,B) 다음이므로 틈 1은 제자리
      expect(placementForRowDrop(rows, 3, 1)).toBeNull();
    });

    it("묶인 행의 사건을 맨 앞으로 보낼 수 있다", () => {
      const rows = buildGrid(merged, "place", VISIBLE);
      expect(placementForRowDrop(rows, 2, 0)).toBe("first");
    });

    it("묶인 행 안의 사건을 그 행 뒤로 놓으면 제자리다", () => {
      const rows = buildGrid(merged, "place", VISIBLE);
      // B는 첫 행의 마지막이므로 틈 1은 제자리
      expect(placementForRowDrop(rows, 2, 1)).toBeNull();
    });
  });

  it("숨긴 열의 사건은 계산에 들어가지 않는다", () => {
    // 공간2만 보이게 하면 B만 남는다.
    const rows = buildGrid(simple, "place", new Set(["place-2"]));
    expect(rows).toHaveLength(1);
    // 보이는 사건이 하나뿐이라 옮길 곳이 없다.
    expect(placementForRowDrop(rows, 2, 0)).toBeNull();
    expect(placementForRowDrop(rows, 2, 1)).toBeNull();
  });
});

describe("placementForInRowDrop", () => {
  /** A(1행) · B,C,D(2행) · E(3행) */
  const events = [
    ev(1, "A", "1년", [1]),
    ev(2, "B", "2년", [1]),
    ev(3, "C", "2년", [2]),
    ev(4, "D", "2년", [1]),
    ev(5, "E", "3년", [2]),
  ];
  const rows = buildGrid(events, "place", VISIBLE);
  const drop = (rowIndex: number, eventId: number, toIndex: number) =>
    placementForInRowDrop(rows, rowIndex, eventId, toIndex, events);

  it("행 안에서 뒤로 옮기면 그 자리 앞 사건 뒤로 간다", () => {
    // B를 뺀 행은 C,D. 자리 2는 D 뒤다.
    expect(drop(1, 2, 2)).toBe(4);
    // 자리 1은 C 뒤다.
    expect(drop(1, 2, 1)).toBe(3);
  });

  it("행 안에서 앞으로 옮기면 그 자리 앞 사건 뒤로 간다", () => {
    // D를 뺀 행은 B,C. 자리 1은 B 뒤다.
    expect(drop(1, 4, 1)).toBe(2);
  });

  it("행의 맨 앞으로 옮기면 앞 행의 마지막 사건 뒤로 간다", () => {
    // 맨 앞이라고 타임라인 맨 앞(first)으로 보내면 앞 행을 넘어가 버린다.
    expect(drop(1, 4, 0)).toBe(1);
  });

  it("첫 행의 맨 앞으로 옮기면 first", () => {
    const merged = [
      ev(1, "A", "1년", [1]),
      ev(2, "B", "1년", [2]),
      ev(3, "C", "2년", [1]),
    ];
    const mergedRows = buildGrid(merged, "place", VISIBLE);
    expect(placementForInRowDrop(mergedRows, 0, 2, 0, merged)).toBe("first");
  });

  it("제자리에 놓으면 null", () => {
    expect(drop(1, 3, 1)).toBeNull();
    expect(drop(1, 2, 0)).toBeNull();
    expect(drop(1, 4, 2)).toBeNull();
  });

  it("그 행에 없는 사건이면 null", () => {
    // 다른 행의 사건을 이 행 한가운데로 넣으면 같은 시각의 행이 둘로 쪼개진다.
    expect(drop(1, 1, 1)).toBeNull();
    expect(drop(1, 99, 0)).toBeNull();
  });

  it("없는 행이면 null", () => {
    expect(drop(9, 2, 0)).toBeNull();
    expect(drop(-1, 2, 0)).toBeNull();
  });

  it("사건이 하나뿐인 행은 옮길 곳이 없다", () => {
    expect(drop(0, 1, 0)).toBeNull();
    expect(drop(0, 1, 1)).toBeNull();
  });

  it("행을 벗어난 자리는 행의 양끝으로 보정한다", () => {
    // B를 행 밖으로 밀어내지 않고 행의 마지막(D 뒤)에 둔다.
    expect(drop(1, 2, 99)).toBe(4);
    // D를 행의 맨 앞(A 뒤)에 둔다.
    expect(drop(1, 4, -5)).toBe(1);
  });

  it("옮긴 결과가 행 안 순서만 바꾼다", () => {
    const moved = reorderById(events, 4, drop(1, 4, 0)!);

    expect(moved.map((e) => e.title)).toEqual(["A", "D", "B", "C", "E"]);
  });

  it("같은 시각이 떨어져서 두 번 나오면 가리킨 행 안에서만 옮긴다", () => {
    // 2년(A,B) · 3년(C) · 2년(D,E). 라벨은 같아도 행은 둘이다.
    const split = [
      ev(1, "A", "2년", [1]),
      ev(2, "B", "2년", [2]),
      ev(3, "C", "3년", [1]),
      ev(4, "D", "2년", [1]),
      ev(5, "E", "2년", [2]),
    ];
    const splitRows = buildGrid(split, "place", VISIBLE);

    // 셋째 행에서 E를 맨 앞으로: 앞 행(C) 뒤로 가야지 첫 행으로 가면 안 된다.
    expect(placementForInRowDrop(splitRows, 2, 5, 0, split)).toBe(3);
    // E는 첫 행의 사건이 아니다.
    expect(placementForInRowDrop(splitRows, 0, 5, 0, split)).toBeNull();
  });

  describe("화면에 안 보이는 사건이 사이에 있을 때", () => {
    /** 공간1만 보인다. H는 공간2에만 있어 격자에 없다. */
    const ONLY_1 = new Set(["place-1"]);

    it("행의 맨 앞으로 옮겨도 앞 시각의 숨은 사건을 넘어가지 않는다", () => {
      // H(1년, 숨음) · A(2년) · B(2년). 격자에는 A,B 한 행뿐이다.
      const all = [
        ev(9, "H", "1년", [2]),
        ev(1, "A", "2년", [1]),
        ev(2, "B", "2년", [1]),
      ];
      const visibleRows = buildGrid(all, "place", ONLY_1);
      const placement = placementForInRowDrop(visibleRows, 0, 2, 0, all);

      // 화면에서는 첫 행의 맨 앞이지만 first로 보내면 H(1년) 앞으로 넘어간다.
      expect(placement).toBe(9);
      expect(reorderById(all, 2, placement!).map((e) => e.title)).toEqual([
        "H",
        "B",
        "A",
      ]);
    });

    it("앞 행과 이 행 사이에 숨은 사건이 있어도 이 행 첫 사건 바로 앞에 놓는다", () => {
      // A(1년) · H(1년 겨울, 숨음) · B(2년) · C(2년)
      const all = [
        ev(1, "A", "1년", [1]),
        ev(9, "H", "1년 겨울", [2]),
        ev(2, "B", "2년", [1]),
        ev(3, "C", "2년", [1]),
      ];
      const visibleRows = buildGrid(all, "place", ONLY_1);
      const placement = placementForInRowDrop(visibleRows, 1, 3, 0, all);

      // 화면의 앞 행 마지막(A) 뒤로 보내면 H보다 앞서 1년과 1년 겨울 사이에 낀다.
      expect(placement).toBe(9);
      expect(reorderById(all, 3, placement!).map((e) => e.title)).toEqual([
        "A",
        "H",
        "C",
        "B",
      ]);
    });
  });
});
