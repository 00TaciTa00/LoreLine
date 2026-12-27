import { and, asc, desc, eq, ilike, isNull, sql } from "drizzle-orm";

import {
  escapeLike,
  likePattern,
  type SearchHit,
  type SearchResults,
} from "../search";
import type { Db } from "./index";
import { character, era, event, place, world } from "./schema";

/** 종류마다 돌려주는 결과 수. 고르는 목록이지 전부 보는 목록이 아니다. */
const DEFAULT_LIMIT = 5;

/**
 * 세계관·사건·인물·공간·기간의 이름을 한 번에 찾는다. 사건은 제목을 본다.
 *
 * 이름의 어디에 있든 일치하고 영문 대소문자를 가리지 않는다(ILIKE). 검색어로
 * 시작하는 이름을 먼저, 그다음은 이름순으로 준다.
 *
 * 지운 항목은 빼고, 지운 세계관의 항목도 뺀다. 항목의 삭제 표시만 믿지 않고
 * 세계관까지 보는 이유: 세계관을 지울 때 하위 항목에 표시가 빠진 것이 있으면
 * 여기로 새어 나온다. 목록 화면은 세계관을 거쳐 들어가니 가려지지만, 검색은
 * 세계관을 거치지 않는다.
 *
 * 쿼리는 다섯 번, 차례로 보낸다. 요청 하나가 DB 연결 하나를 쓰기 때문에
 * 한꺼번에 보내도 그 연결에서 줄을 선다.
 *
 * @param query normalizeSearchQuery를 거친 검색어
 * @param limit 종류마다 돌려줄 최대 수
 */
export async function searchAll(
  db: Db,
  query: string,
  limit: number = DEFAULT_LIMIT,
): Promise<SearchResults> {
  const pattern = likePattern(query);
  const startsWith = `${escapeLike(query)}%`;

  const worlds = await db
    .select({ id: world.id, name: world.name })
    .from(world)
    .where(and(isNull(world.deletedAt), ilike(world.name, pattern)))
    .orderBy(
      desc(sql`${world.name} ILIKE ${startsWith}`),
      asc(world.name),
      asc(world.id),
    )
    .limit(limit);

  const events = await db
    .select({
      id: event.id,
      worldId: world.id,
      worldName: world.name,
      name: event.title,
      detail: event.displayTime,
    })
    .from(event)
    .innerJoin(world, eq(event.worldId, world.id))
    .where(
      and(
        isNull(event.deletedAt),
        isNull(world.deletedAt),
        ilike(event.title, pattern),
      ),
    )
    .orderBy(
      desc(sql`${event.title} ILIKE ${startsWith}`),
      asc(event.title),
      asc(event.id),
    )
    .limit(limit);

  /** 인물·공간·기간은 열이 같다(이름, 색). */
  const searchNamed = async (
    table: typeof character | typeof place | typeof era,
    kind: SearchHit["kind"],
  ): Promise<SearchHit[]> => {
    const rows = await db
      .select({
        id: table.id,
        worldId: world.id,
        worldName: world.name,
        name: table.name,
        color: table.color,
      })
      .from(table)
      .innerJoin(world, eq(table.worldId, world.id))
      .where(
        and(
          isNull(table.deletedAt),
          isNull(world.deletedAt),
          ilike(table.name, pattern),
        ),
      )
      .orderBy(
        desc(sql`${table.name} ILIKE ${startsWith}`),
        asc(table.name),
        asc(table.id),
      )
      .limit(limit);

    return rows.map((row) => ({ kind, ...row, detail: null }));
  };

  return {
    worlds: worlds.map((w) => ({
      kind: "world",
      id: w.id,
      worldId: w.id,
      worldName: w.name,
      name: w.name,
      color: null,
      detail: null,
    })),
    events: events.map((e) => ({ kind: "event", ...e, color: null })),
    characters: await searchNamed(character, "character"),
    places: await searchNamed(place, "place"),
    eras: await searchNamed(era, "era"),
  };
}
