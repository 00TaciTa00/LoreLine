export type World = {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/** 세계관 안에 든 것의 수. 지운 항목은 세지 않는다. */
export type WorldCounts = {
  events: number;
  characters: number;
  places: number;
  eras: number;
};

/** 세계관 목록(`GET /api/worlds`)의 한 줄. 단건 조회에는 개수가 없다. */
export type WorldListItem = World & { counts: WorldCounts };

export type Era = {
  id: number;
  worldId: number;
  name: string;
  description: string | null;
  color: string;
  /** 목록 순서. BIGINT라 문자열로 온다. */
  sortKey: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type Place = {
  id: number;
  worldId: number;
  name: string;
  description: string | null;
  color: string;
  /** 목록·격자 열 순서. BIGINT라 문자열로 온다. */
  sortKey: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type Character = {
  id: number;
  worldId: number;
  name: string;
  description: string | null;
  color: string;
  /** 목록·격자 열 순서. BIGINT라 문자열로 온다. */
  sortKey: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/**
 * 공간·인물 관계 없이 사건 자체만 담은 형태.
 *
 * 공간/인물 상세 API(`/places/:id`, `/characters/:id`)의 관련 사건 목록이
 * 이 모양으로 온다. 관계까지 필요하면 `useEvents`의 EventItem을 쓸 것.
 */
export type EventSummary = {
  id: number;
  worldId: number;
  timelineId: number;
  title: string;
  description: string | null;
  /** 상위 기간은 조인하지 않고 id만 온다. 이름이 필요하면 EventItem을 쓸 것. */
  eraId: number | null;
  displayTime: string;
  sortKey: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

// sort_key(BIGINT)는 API 응답에서 문자열로 직렬화된다.
export type EventItem = {
  id: number;
  worldId: number;
  timelineId: number;
  title: string;
  description: string | null;
  era: Era | null;
  displayTime: string;
  sortKey: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  places: Place[];
  characters: Character[];
};

/**
 * 사건을 시퀀스 어디에 놓을지. "first"=맨 앞, "end"=맨 뒤,
 * 숫자=해당 사건 바로 뒤. 생략하면 생성 시 맨 뒤, 수정 시 순서 유지.
 */
export type EventPlacement = "first" | "end" | number;

export type EventInput = {
  title: string;
  /** 상위 기간 id. 고르지 않으면 null. */
  eraId?: number | null;
  displayTime: string;
  description?: string | null;
  placeIds: number[];
  characterIds: number[];
  placement?: EventPlacement;
};
