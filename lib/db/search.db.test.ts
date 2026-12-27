import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Db } from "./index";
import { character, era, event, place, timeline, world } from "./schema";
import { searchAll } from "./search";
import { createTestDb, resetTables } from "./test-db";

describe("searchAll", () => {
  let db: Db;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const testDb = await createTestDb();
    db = testDb.db;
    close = testDb.close;
  });

  afterAll(async () => {
    await close();
  });

  beforeEach(async () => {
    await resetTables(db);
  });

  async function seedWorld(name: string) {
    const [w] = await db
      .insert(world)
      .values({ name })
      .returning({ id: world.id });
    const [t] = await db
      .insert(timeline)
      .values({ worldId: w.id, name: "메인" })
      .returning({ id: timeline.id });

    return { worldId: w.id, timelineId: t.id };
  }

  async function seedEvent(
    w: { worldId: number; timelineId: number },
    title: string,
    displayTime = "1년",
  ) {
    const [e] = await db
      .insert(event)
      .values({ ...w, title, displayTime, sortKey: BigInt(1000) })
      .returning({ id: event.id });

    return e.id;
  }

  it("다섯 종류의 이름을 한 번에 찾는다", async () => {
    const w = await seedWorld("왕국 연대기");
    await seedEvent(w, "왕국의 몰락", "3년 겨울");
    await db
      .insert(character)
      .values({ worldId: w.worldId, name: "왕국의 기사", color: "#ef4444" });
    await db.insert(place).values({ worldId: w.worldId, name: "옛 왕국 터" });
    await db.insert(era).values({ worldId: w.worldId, name: "왕국 시대" });

    const results = await searchAll(db, "왕국");

    expect(results.worlds.map((h) => h.name)).toEqual(["왕국 연대기"]);
    expect(results.events.map((h) => h.name)).toEqual(["왕국의 몰락"]);
    expect(results.characters.map((h) => h.name)).toEqual(["왕국의 기사"]);
    expect(results.places.map((h) => h.name)).toEqual(["옛 왕국 터"]);
    expect(results.eras.map((h) => h.name)).toEqual(["왕국 시대"]);
  });

  it("결과에 종류, 번호, 세계관, 색, 덧붙일 말이 들어 있다", async () => {
    const w = await seedWorld("아르텔 대륙기");
    const eventId = await seedEvent(w, "국경의 봉화", "즉위 3년");
    await db
      .insert(character)
      .values({ worldId: w.worldId, name: "국경 수비대장", color: "#ef4444" });

    const results = await searchAll(db, "국경");

    expect(results.events[0]).toEqual({
      kind: "event",
      id: eventId,
      worldId: w.worldId,
      worldName: "아르텔 대륙기",
      name: "국경의 봉화",
      color: null,
      // 사건은 시점 라벨을 덧붙인다. 같은 이름의 사건을 가려낼 수 있다.
      detail: "즉위 3년",
    });
    expect(results.characters[0]).toMatchObject({
      kind: "character",
      worldId: w.worldId,
      worldName: "아르텔 대륙기",
      color: "#ef4444",
      detail: null,
    });
  });

  it("세계관 결과는 자기 자신이 세계관이다", async () => {
    const w = await seedWorld("아르텔 대륙기");

    const [found] = (await searchAll(db, "아르텔")).worlds;

    expect(found).toMatchObject({
      kind: "world",
      id: w.worldId,
      worldId: w.worldId,
      worldName: "아르텔 대륙기",
    });
  });

  it("이름 가운데에 있어도 찾고, 영문 대소문자를 가리지 않는다", async () => {
    const w = await seedWorld("세계");
    await db.insert(place).values({ worldId: w.worldId, name: "Old Harbor" });

    expect((await searchAll(db, "harbor")).places).toHaveLength(1);
    expect((await searchAll(db, "OLD")).places).toHaveLength(1);
  });

  it("%와 _를 글자 그대로 찾는다", async () => {
    const w = await seedWorld("세계");
    await db.insert(place).values([
      { worldId: w.worldId, name: "100% 광장" },
      { worldId: w.worldId, name: "평범한 광장" },
    ]);

    // 막지 않으면 "%"는 전부와 일치한다.
    expect((await searchAll(db, "%")).places.map((h) => h.name)).toEqual([
      "100% 광장",
    ]);
    expect((await searchAll(db, "_")).places).toEqual([]);
  });

  it("지운 항목은 나오지 않는다", async () => {
    const w = await seedWorld("세계");
    await db.insert(character).values({
      worldId: w.worldId,
      name: "사라진 기사",
      deletedAt: new Date(),
    });
    await db
      .insert(character)
      .values({ worldId: w.worldId, name: "남은 기사" });

    expect((await searchAll(db, "기사")).characters.map((h) => h.name)).toEqual(
      ["남은 기사"],
    );
  });

  it("지운 세계관과 그 안의 항목은 나오지 않는다", async () => {
    // 세계관을 지울 때 하위 항목에 삭제 표시가 빠진 경우(기간)가 있어도
    // 새어 나오면 안 된다. 그래서 항목의 표시만 믿지 않고 세계관도 본다.
    const gone = await seedWorld("지운 세계의 탑");
    await seedEvent(gone, "탑이 무너지다");
    await db.insert(era).values({ worldId: gone.worldId, name: "탑의 시대" });
    await db.insert(place).values({ worldId: gone.worldId, name: "탑" });
    await db
      .update(world)
      .set({ deletedAt: new Date() })
      .where(eq(world.id, gone.worldId));

    const results = await searchAll(db, "탑");

    expect(results).toEqual({
      worlds: [],
      events: [],
      characters: [],
      places: [],
      eras: [],
    });
  });

  it("여러 세계관에 걸쳐 찾고, 어느 세계관인지 알려 준다", async () => {
    const a = await seedWorld("가 세계");
    const b = await seedWorld("나 세계");
    await db.insert(character).values([
      { worldId: a.worldId, name: "기사 로한" },
      { worldId: b.worldId, name: "기사 엘라" },
    ]);

    const found = (await searchAll(db, "기사")).characters;

    expect(found.map((h) => [h.name, h.worldName])).toEqual([
      ["기사 로한", "가 세계"],
      ["기사 엘라", "나 세계"],
    ]);
  });

  it("검색어로 시작하는 이름을 먼저, 그다음은 이름순으로 준다", async () => {
    const w = await seedWorld("세계");
    await db.insert(place).values([
      { worldId: w.worldId, name: "옛 왕궁" },
      { worldId: w.worldId, name: "왕궁 정원" },
      { worldId: w.worldId, name: "왕궁" },
    ]);

    expect((await searchAll(db, "왕궁")).places.map((h) => h.name)).toEqual([
      "왕궁",
      "왕궁 정원",
      "옛 왕궁",
    ]);
  });

  it("종류마다 정한 수까지만 준다", async () => {
    const w = await seedWorld("세계");
    await db.insert(place).values(
      Array.from({ length: 8 }, (_, i) => ({
        worldId: w.worldId,
        name: `광장 ${i}`,
      })),
    );

    expect((await searchAll(db, "광장", 3)).places).toHaveLength(3);
    // 정하지 않으면 5개다.
    expect((await searchAll(db, "광장")).places).toHaveLength(5);
  });

  it("일치하는 것이 없으면 다섯 종류 모두 빈 배열이다", async () => {
    await seedWorld("세계");

    expect(await searchAll(db, "없는 이름")).toEqual({
      worlds: [],
      events: [],
      characters: [],
      places: [],
      eras: [],
    });
  });
});
