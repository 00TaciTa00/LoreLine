import { describe, expect, it } from "vitest";

import type { Era, EventItem } from "@/lib/api/types";

import { NO_ERA_LABEL } from "./era-groups";
import { describeEraSpan, eraShares, summarizeEras } from "./era-summary";

function era(id: number, name: string, color = "#111"): Era {
  return {
    id,
    worldId: 1,
    name,
    description: null,
    color,
    sortKey: String(id * 1000),
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
  };
}

function ev(id: number, eraOf: Era | null, displayTime: string): EventItem {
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
    places: [],
    characters: [],
  };
}

const dawn = era(1, "대륙 여명기", "#f97316");
const empire = era(2, "제국 통치 기간", "#ef4444");
const split = era(3, "분열의 시대", "#f59e0b");
const eras = [dawn, empire, split];

/** 시안과 같은 자료: 2건 · 6건 · 2건 */
const events = [
  ev(1, dawn, "여명 1년"),
  ev(2, dawn, "여명 12년"),
  ev(3, empire, "건국 원년"),
  ev(4, empire, "즉위 1년 봄"),
  ev(5, empire, "즉위 3년"),
  ev(6, empire, "즉위 3년"),
  ev(7, empire, "즉위 9년"),
  ev(8, empire, "즉위 12년"),
  ev(9, split, "분열 원년"),
  ev(10, split, "분열 4년"),
];

describe("summarizeEras", () => {
  it("기간마다 사건 수를 센다", () => {
    const summary = summarizeEras(events, eras);

    expect(summary.eras.map((s) => s.eventCount)).toEqual([2, 6, 2]);
    expect(summary.totalCount).toBe(10);
    expect(summary.unassignedCount).toBe(0);
  });

  it("받은 기간 순서를 그대로 지킨다", () => {
    const summary = summarizeEras(events, [split, dawn, empire]);

    expect(summary.eras.map((s) => s.era.id)).toEqual([3, 1, 2]);
  });

  it("첫 시점과 마지막 시점은 작중 순서의 첫 사건과 마지막 사건의 것이다", () => {
    const [, empireSummary] = summarizeEras(events, eras).eras;

    expect(empireSummary.firstLabel).toBe("건국 원년");
    expect(empireSummary.lastLabel).toBe("즉위 12년");
  });

  it("같은 시점 라벨은 하나로 모아 센다", () => {
    const [, empireSummary] = summarizeEras(events, eras).eras;

    expect(empireSummary.labels).toEqual([
      { label: "건국 원년", count: 1 },
      { label: "즉위 1년 봄", count: 1 },
      { label: "즉위 3년", count: 2 },
      { label: "즉위 9년", count: 1 },
      { label: "즉위 12년", count: 1 },
    ]);
  });

  it("라벨은 처음 나온 순서로 놓는다", () => {
    const summary = summarizeEras(
      [ev(1, dawn, "봄"), ev(2, dawn, "가을"), ev(3, dawn, "봄")],
      [dawn],
    );

    expect(summary.eras[0].labels).toEqual([
      { label: "봄", count: 2 },
      { label: "가을", count: 1 },
    ]);
  });

  it("같은 라벨이 떨어져 다시 나오면 마지막 시점은 마지막 사건의 라벨이다", () => {
    // 라벨 목록의 끝("가을")이 아니라 마지막 사건의 라벨("봄")이어야 한다.
    const summary = summarizeEras(
      [ev(1, dawn, "봄"), ev(2, dawn, "가을"), ev(3, dawn, "봄")],
      [dawn],
    );

    expect(summary.eras[0].firstLabel).toBe("봄");
    expect(summary.eras[0].lastLabel).toBe("봄");
  });

  it("떨어져 있는 사건도 같은 기간으로 모은다", () => {
    const summary = summarizeEras(
      [ev(1, dawn, "a"), ev(2, empire, "b"), ev(3, dawn, "c")],
      [dawn, empire],
    );

    expect(summary.eras[0].eventCount).toBe(2);
    expect(summary.eras[0].firstLabel).toBe("a");
    expect(summary.eras[0].lastLabel).toBe("c");
  });

  it("사건이 없는 기간도 남긴다", () => {
    const summary = summarizeEras([ev(1, dawn, "a")], [dawn, empire]);

    expect(summary.eras[1]).toEqual({
      era: empire,
      eventCount: 0,
      firstLabel: null,
      lastLabel: null,
      labels: [],
    });
  });

  it("기간이 없는 사건은 따로 센다", () => {
    const summary = summarizeEras(
      [ev(1, dawn, "a"), ev(2, null, "b"), ev(3, null, "c")],
      [dawn],
    );

    expect(summary.unassignedCount).toBe(2);
    expect(summary.totalCount).toBe(3);
    expect(summary.eras[0].eventCount).toBe(1);
  });

  it("목록에 없는 기간을 가리키는 사건은 기간 없음으로 센다", () => {
    // 지워진 기간. 카드가 없으므로 어느 카드에도 넣을 수 없다.
    const summary = summarizeEras([ev(1, split, "a")], [dawn]);

    expect(summary.unassignedCount).toBe(1);
    expect(summary.eras[0].eventCount).toBe(0);
  });

  it("사건도 기간도 없으면 빈 요약이다", () => {
    expect(summarizeEras([], [])).toEqual({
      eras: [],
      unassignedCount: 0,
      totalCount: 0,
    });
  });
});

describe("eraShares", () => {
  it("사건이 있는 기간을 순서대로 조각으로 만든다", () => {
    expect(eraShares(summarizeEras(events, eras))).toEqual([
      { key: "1", name: "대륙 여명기", color: "#f97316", count: 2 },
      { key: "2", name: "제국 통치 기간", color: "#ef4444", count: 6 },
      { key: "3", name: "분열의 시대", color: "#f59e0b", count: 2 },
    ]);
  });

  it("사건이 없는 기간은 조각을 만들지 않는다", () => {
    // 너비가 0인 조각은 이름만 덩그러니 남는다.
    const shares = eraShares(summarizeEras([ev(1, dawn, "a")], eras));

    expect(shares.map((s) => s.name)).toEqual(["대륙 여명기"]);
  });

  it("기간이 없는 사건이 있으면 맨 뒤에 색 없는 조각을 둔다", () => {
    // 빼면 "연표 전체에서 차지하는 비중"이라는 말이 틀려진다.
    const shares = eraShares(
      summarizeEras([ev(1, dawn, "a"), ev(2, null, "b")], [dawn]),
    );

    expect(shares).toEqual([
      { key: "1", name: "대륙 여명기", color: "#f97316", count: 1 },
      { key: "none", name: NO_ERA_LABEL, color: null, count: 1 },
    ]);
  });

  it("사건이 하나도 없으면 조각도 없다", () => {
    expect(eraShares(summarizeEras([], eras))).toEqual([]);
  });
});

describe("describeEraSpan", () => {
  const [dawnSummary, empireSummary] = summarizeEras(events, eras).eras;

  it("사건 수와 첫 시점 → 마지막 시점을 적는다", () => {
    expect(describeEraSpan(empireSummary)).toBe(
      "사건 6건 · 건국 원년 → 즉위 12년",
    );
    expect(describeEraSpan(dawnSummary)).toBe(
      "사건 2건 · 여명 1년 → 여명 12년",
    );
  });

  it("첫 시점과 마지막 시점이 같으면 한 번만 적는다", () => {
    const [only] = summarizeEras([ev(1, dawn, "여명 1년")], [dawn]).eras;
    const [same] = summarizeEras(
      [ev(1, dawn, "봄"), ev(2, dawn, "봄")],
      [dawn],
    ).eras;

    expect(describeEraSpan(only)).toBe("사건 1건 · 여명 1년");
    expect(describeEraSpan(same)).toBe("사건 2건 · 봄");
  });

  it("사건이 없으면 수만 적는다", () => {
    const [none] = summarizeEras([], [dawn]).eras;

    expect(describeEraSpan(none)).toBe("사건 0건");
  });
});
