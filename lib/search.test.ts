import { describe, expect, it } from "vitest";

import {
  emptySearchResults,
  flattenSearchResults,
  likePattern,
  normalizeSearchQuery,
  searchHitHref,
  type SearchHit,
  type SearchResults,
} from "./search";

function hit(partial: Partial<SearchHit> & Pick<SearchHit, "kind">): SearchHit {
  return {
    id: 7,
    worldId: 3,
    worldName: "아르텔 대륙기",
    name: "이름",
    color: null,
    detail: null,
    ...partial,
  };
}

describe("normalizeSearchQuery", () => {
  it("앞뒤 공백을 뗀다", () => {
    expect(normalizeSearchQuery("  왕궁  ")).toBe("왕궁");
  });

  it("가운데 이어진 공백을 한 칸으로 줄인다", () => {
    expect(normalizeSearchQuery("국경의   봉화")).toBe("국경의 봉화");
  });

  it("한 글자도 검색어다", () => {
    // 한글은 한 글자 이름이 흔하다("숲").
    expect(normalizeSearchQuery("숲")).toBe("숲");
  });

  it("비었거나 공백뿐이면 null이다", () => {
    expect(normalizeSearchQuery("")).toBeNull();
    expect(normalizeSearchQuery("   ")).toBeNull();
  });

  it("문자열이 아니면 null이다", () => {
    expect(normalizeSearchQuery(null)).toBeNull();
    expect(normalizeSearchQuery(undefined)).toBeNull();
    expect(normalizeSearchQuery(12)).toBeNull();
  });

  it("너무 길면 100자에서 자른다", () => {
    expect(normalizeSearchQuery("가".repeat(300))).toHaveLength(100);
  });
});

describe("likePattern", () => {
  it("앞뒤에 %를 붙여 부분 일치로 만든다", () => {
    expect(likePattern("왕궁")).toBe("%왕궁%");
  });

  it("%와 _는 글자 그대로 찾도록 막는다", () => {
    // 막지 않으면 "%"를 검색했을 때 전부가 나온다.
    expect(likePattern("100%")).toBe("%100\\%%");
    expect(likePattern("a_b")).toBe("%a\\_b%");
  });

  it("역슬래시도 막는다", () => {
    expect(likePattern("a\\b")).toBe("%a\\\\b%");
  });
});

describe("searchHitHref", () => {
  it("세계관은 그 타임라인으로 간다", () => {
    expect(searchHitHref(hit({ kind: "world", id: 3, worldId: 3 }))).toBe(
      "/worlds/3",
    );
  });

  it("사건은 타임라인에 사건 번호를 붙여 간다", () => {
    expect(searchHitHref(hit({ kind: "event" }))).toBe("/worlds/3?event=7");
  });

  it("인물과 공간은 그 페이지에 번호를 붙여 간다", () => {
    expect(searchHitHref(hit({ kind: "character" }))).toBe(
      "/worlds/3/characters?id=7",
    );
    expect(searchHitHref(hit({ kind: "place" }))).toBe("/worlds/3/places?id=7");
  });

  it("기간은 시간 페이지의 그 카드로 간다", () => {
    expect(searchHitHref(hit({ kind: "era" }))).toBe("/worlds/3/eras#era-7");
  });
});

describe("flattenSearchResults", () => {
  const results: SearchResults = {
    ...emptySearchResults(),
    events: [hit({ kind: "event", id: 1 }), hit({ kind: "event", id: 2 })],
    worlds: [hit({ kind: "world", id: 3 })],
    eras: [hit({ kind: "era", id: 4 })],
  };

  it("화면에 보이는 순서(세계관, 사건, 인물, 공간, 기간)로 편다", () => {
    // 화살표 키가 이 순서로 움직인다.
    expect(
      flattenSearchResults(results).map((h) => `${h.kind}:${h.id}`),
    ).toEqual(["world:3", "event:1", "event:2", "era:4"]);
  });

  it("결과가 없으면 빈 배열이다", () => {
    expect(flattenSearchResults(emptySearchResults())).toEqual([]);
  });
});
