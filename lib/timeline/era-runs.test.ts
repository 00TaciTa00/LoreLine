import { describe, expect, it } from "vitest";

import type { Era, EventItem } from "@/lib/api/types";

import { NO_ERA_LABEL } from "./era-groups";
import { buildEraRuns } from "./era-runs";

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

function ev(id: number, eraOf: Era | null): EventItem {
  return {
    id,
    worldId: 1,
    timelineId: 1,
    title: `사건 ${id}`,
    description: null,
    era: eraOf,
    displayTime: "t",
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

/** 구간마다 "이름: 사건 id들"로 줄여 본다. */
function shape(events: EventItem[]) {
  return buildEraRuns(events).map(
    (run) => `${run.name}: ${run.events.map((e) => e.id).join(",")}`,
  );
}

describe("buildEraRuns", () => {
  it("사건이 없으면 구간도 없다", () => {
    expect(buildEraRuns([])).toEqual([]);
  });

  it("같은 기간이 이어지는 동안은 한 구간이다", () => {
    expect(shape([ev(1, dawn), ev(2, dawn), ev(3, empire)])).toEqual([
      "대륙 여명기: 1,2",
      "제국 통치 기간: 3",
    ]);
  });

  it("사건 순서를 바꾸지 않는다", () => {
    // 전체 보기는 작중 순서가 축이다. 기간별 보기(buildEraGroups)처럼
    // 떨어진 것을 한데 모으면 순서가 깨진다.
    const events = [ev(1, dawn), ev(2, empire), ev(3, dawn)];

    expect(buildEraRuns(events).flatMap((run) => run.events)).toEqual(events);
  });

  it("같은 기간이 떨어져 다시 나오면 구간을 새로 연다", () => {
    expect(shape([ev(1, dawn), ev(2, empire), ev(3, dawn)])).toEqual([
      "대륙 여명기: 1",
      "제국 통치 기간: 2",
      "대륙 여명기: 3",
    ]);
  });

  it("같은 기간이 두 번 나와도 구간의 key는 서로 다르다", () => {
    const keys = buildEraRuns([ev(1, dawn), ev(2, empire), ev(3, dawn)]).map(
      (run) => run.key,
    );

    expect(new Set(keys).size).toBe(3);
  });

  it("기간이 없는 사건은 '기간 없음' 구간에 색 없이 모인다", () => {
    const [run] = buildEraRuns([ev(1, null), ev(2, null)]);

    expect(run).toMatchObject({ name: NO_ERA_LABEL, color: null });
    expect(run.events.map((e) => e.id)).toEqual([1, 2]);
  });

  it("기간이 있는 사건과 없는 사건은 같은 구간에 넣지 않는다", () => {
    expect(shape([ev(1, dawn), ev(2, null), ev(3, dawn)])).toEqual([
      "대륙 여명기: 1",
      `${NO_ERA_LABEL}: 2`,
      "대륙 여명기: 3",
    ]);
  });

  it("이름이 같아도 다른 기간이면 구간을 나눈다", () => {
    // 이름이 아니라 id로 가른다. 이름은 겹칠 수 있다.
    const twin = era(3, "대륙 여명기", "#000");

    expect(buildEraRuns([ev(1, dawn), ev(2, twin)])).toHaveLength(2);
  });

  it("구간마다 색과, 첫 사건이 전체 목록에서 몇 번째인지를 준다", () => {
    // 끌어서 옮길 때 자리를 전체 목록 기준으로 세야 한다. 구간 안에서의
    // 순번으로 세면 둘째 구간부터 엉뚱한 자리에 놓인다.
    const runs = buildEraRuns([
      ev(1, dawn),
      ev(2, dawn),
      ev(3, empire),
      ev(4, null),
    ]);

    expect(runs.map((run) => [run.color, run.startIndex])).toEqual([
      ["#f97316", 0],
      ["#ef4444", 2],
      [null, 3],
    ]);
  });
});
