import { NextRequest } from "next/server";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { readJson, setRouteDb } from "@/lib/api/route-test";
import type { Db } from "@/lib/db";
import { character, place, world } from "@/lib/db/schema";
import { createTestDb, resetTables } from "@/lib/db/test-db";
import type { SearchResults } from "@/lib/search";

vi.mock("@/lib/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db")>();
  const { withTestDb } = await import("@/lib/api/route-test");
  return { ...actual, withDb: withTestDb };
});

// 모킹이 적용된 뒤에 불러와야 핸들러가 바뀐 withDb를 본다.
const { GET } = await import("./route");

/** 검색어를 주소에 실어 보낸다. 값이 없으면 q 자체를 뺀다. */
function searchRequest(q?: string): NextRequest {
  const url = new URL("http://test.local/api/search");
  if (q !== undefined) url.searchParams.set("q", q);

  return new NextRequest(url);
}

const EMPTY: SearchResults = {
  worlds: [],
  events: [],
  characters: [],
  places: [],
  eras: [],
};

describe("GET /api/search", () => {
  let db: Db;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const testDb = await createTestDb();
    db = testDb.db;
    close = testDb.close;
    setRouteDb(db);
  });

  afterAll(async () => {
    setRouteDb(null);
    await close();
  });

  beforeEach(async () => {
    await resetTables(db);

    const [w] = await db
      .insert(world)
      .values({ name: "아르텔 대륙기" })
      .returning({ id: world.id });
    await db.insert(character).values({ worldId: w.id, name: "카슬" });
    await db.insert(place).values({ worldId: w.id, name: "왕궁" });
  });

  it("검색어와 일치하는 항목을 종류별로 돌려준다", async () => {
    const { status, body } = await readJson(await GET(searchRequest("왕궁")));
    const results = body.results as SearchResults;

    expect(status).toBe(200);
    expect(results.places.map((h) => h.name)).toEqual(["왕궁"]);
    expect(results.characters).toEqual([]);
  });

  it("검색어 앞뒤의 공백은 무시한다", async () => {
    const { body } = await readJson(await GET(searchRequest("  카슬  ")));

    expect((body.results as SearchResults).characters).toHaveLength(1);
  });

  it("검색어가 없거나 공백뿐이면 빈 결과다", async () => {
    // 오류로 답하지 않는다. 입력 칸을 비웠을 뿐인 상태이기 때문이다.
    for (const q of [undefined, "", "   "]) {
      const { status, body } = await readJson(await GET(searchRequest(q)));

      expect(status).toBe(200);
      expect(body.results).toEqual(EMPTY);
    }
  });

  it("%는 모든 항목과 일치하지 않는다", async () => {
    const { body } = await readJson(await GET(searchRequest("%")));

    expect(body.results).toEqual(EMPTY);
  });
});
