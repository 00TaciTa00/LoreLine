import { describe, expect, it } from "vitest";

import { isWorldEmpty, summarizeWorlds } from "./world-list";

const counts = (
  events: number,
  characters: number,
  places: number,
  eras: number,
) => ({ events, characters, places, eras });

describe("isWorldEmpty", () => {
  it("아무것도 없으면 빈 세계관이다", () => {
    expect(isWorldEmpty(counts(0, 0, 0, 0))).toBe(true);
  });

  it("사건이 있으면 빈 세계관이 아니다", () => {
    expect(isWorldEmpty(counts(1, 0, 0, 0))).toBe(false);
  });

  it("사건이 없어도 인물·공간·기간 중 하나라도 있으면 비어 있지 않다", () => {
    // 인물을 여섯 명 적어 둔 세계관에 "아직 비어 있어요"라고 하면 거짓말이다.
    expect(isWorldEmpty(counts(0, 6, 0, 0))).toBe(false);
    expect(isWorldEmpty(counts(0, 0, 2, 0))).toBe(false);
    expect(isWorldEmpty(counts(0, 0, 0, 3))).toBe(false);
  });
});

describe("summarizeWorlds", () => {
  it("세계관 수와 사건 수의 합을 낸다", () => {
    expect(
      summarizeWorlds([
        { counts: counts(10, 6, 5, 3) },
        { counts: counts(11, 9, 9, 6) },
        { counts: counts(0, 0, 0, 0) },
      ]),
    ).toEqual({ worlds: 3, events: 21 });
  });

  it("세계관이 없으면 둘 다 0이다", () => {
    expect(summarizeWorlds([])).toEqual({ worlds: 0, events: 0 });
  });
});
