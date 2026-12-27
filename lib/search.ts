/**
 * 전체 검색에서 서버와 화면이 함께 쓰는 것들. DB도 React도 모르는 순수 코드다.
 */

export type SearchKind = "world" | "event" | "character" | "place" | "era";

/** 검색 결과 한 줄 */
export type SearchHit = {
  kind: SearchKind;
  id: number;
  /** 이 항목이 든 세계관. 세계관 결과라면 자기 자신이다. */
  worldId: number;
  worldName: string;
  /** 사건이면 제목 */
  name: string;
  /** 인물·공간·기간의 색. 세계관과 사건은 색이 없다. */
  color: string | null;
  /** 이름 옆에 덧붙일 말. 사건이면 시점 라벨. */
  detail: string | null;
};

export type SearchResults = {
  worlds: SearchHit[];
  events: SearchHit[];
  characters: SearchHit[];
  places: SearchHit[];
  eras: SearchHit[];
};

/** 검색어의 최대 길이. 이보다 긴 이름을 통째로 찾을 일은 없다. */
const MAX_QUERY_LENGTH = 100;

/** 화면에 묶어 보이는 순서와 묶음 제목 */
export const SEARCH_GROUPS: { key: keyof SearchResults; label: string }[] = [
  { key: "worlds", label: "세계관" },
  { key: "events", label: "사건" },
  { key: "characters", label: "인물" },
  { key: "places", label: "공간" },
  { key: "eras", label: "기간" },
];

export function emptySearchResults(): SearchResults {
  return { worlds: [], events: [], characters: [], places: [], eras: [] };
}

/**
 * 받은 검색어를 다듬는다. 찾을 것이 없으면 null이다.
 *
 * 앞뒤 공백을 떼고 가운데 이어진 공백은 한 칸으로 줄인다. 글자 수의 아래
 * 한도는 두지 않는다. 한글은 한 글자 이름("숲")이 흔하다.
 */
export function normalizeSearchQuery(raw: unknown): string | null {
  if (typeof raw !== "string") return null;

  const query = raw.trim().replace(/\s+/g, " ").slice(0, MAX_QUERY_LENGTH);

  return query === "" ? null : query;
}

/** LIKE에서 뜻이 있는 글자(%, _, \)를 글자 그대로 찾도록 막는다. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/** 검색어가 어디에 있든 일치하는 LIKE 패턴 */
export function likePattern(query: string): string {
  return `%${escapeLike(query)}%`;
}

/**
 * 결과를 골랐을 때 갈 주소.
 *
 * 사건은 따로 페이지가 없다. 타임라인에 사건 번호를 붙여 보내면 그쪽이
 * 편집 패널을 연다. 인물·공간은 목록과 상세가 한 페이지라 고른 항목을
 * 주소에 실어 보낸다.
 */
export function searchHitHref(hit: SearchHit): string {
  const base = `/worlds/${hit.worldId}`;

  switch (hit.kind) {
    case "world":
      return base;
    case "event":
      return `${base}?event=${hit.id}`;
    case "character":
      return `${base}/characters?id=${hit.id}`;
    case "place":
      return `${base}/places?id=${hit.id}`;
    case "era":
      return `${base}/eras#era-${hit.id}`;
  }
}

/** 결과를 화면에 보이는 순서대로 한 줄로 편다. 화살표 키가 이 순서로 움직인다. */
export function flattenSearchResults(results: SearchResults): SearchHit[] {
  return SEARCH_GROUPS.flatMap((group) => results[group.key]);
}
