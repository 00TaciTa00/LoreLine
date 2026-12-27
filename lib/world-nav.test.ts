import { describe, expect, it } from "vitest";

import { currentSection, switchWorldHref, worldNavItems } from "./world-nav";

describe("worldNavItems", () => {
  it("타임라인·시간·공간·인물 순서로 주소를 만든다", () => {
    const items = worldNavItems(3);

    expect(items.map((i) => i.label)).toEqual([
      "타임라인",
      "시간",
      "공간",
      "인물",
    ]);
    expect(items.map((i) => i.href)).toEqual([
      "/worlds/3",
      "/worlds/3/eras",
      "/worlds/3/places",
      "/worlds/3/characters",
    ]);
  });

  it("받은 개수를 메뉴에 붙인다", () => {
    const items = worldNavItems(3, {
      timeline: 10,
      eras: 3,
      places: 5,
      characters: 6,
    });

    expect(items.map((i) => i.count)).toEqual([10, 3, 5, 6]);
  });

  it("아직 못 받은 개수는 0이 아니라 undefined로 둔다", () => {
    // 0으로 두면 불러오는 동안 "아무것도 없다"고 잘못 알린다.
    const items = worldNavItems(3, { places: 0 });

    expect(items.map((i) => i.count)).toEqual([
      undefined,
      undefined,
      0,
      undefined,
    ]);
  });
});

describe("currentSection", () => {
  it("세계관 주소 그대로면 타임라인이다", () => {
    expect(currentSection("/worlds/3", 3)).toBe("timeline");
    expect(currentSection("/worlds/3/", 3)).toBe("timeline");
  });

  it("하위 주소로 메뉴를 가린다", () => {
    expect(currentSection("/worlds/3/eras", 3)).toBe("eras");
    expect(currentSection("/worlds/3/places", 3)).toBe("places");
    expect(currentSection("/worlds/3/characters", 3)).toBe("characters");
  });

  it("메뉴 아래 더 깊은 주소도 그 메뉴로 본다", () => {
    expect(currentSection("/worlds/3/places/7", 3)).toBe("places");
  });

  it("번호가 앞부분만 같은 다른 세계관은 아니다", () => {
    // "/worlds/30"은 "/worlds/3"으로 시작하지만 다른 세계관이다.
    expect(currentSection("/worlds/30", 3)).toBeNull();
    expect(currentSection("/worlds/30/places", 3)).toBeNull();
  });

  it("이름이 앞부분만 같은 다른 주소는 그 메뉴가 아니다", () => {
    expect(currentSection("/worlds/3/placeship", 3)).toBeNull();
  });

  it("세계관 밖이거나 모르는 주소면 null", () => {
    expect(currentSection("/", 3)).toBeNull();
    expect(currentSection("/worlds/3/unknown", 3)).toBeNull();
  });
});

describe("switchWorldHref", () => {
  it("보고 있던 메뉴를 유지한 채 세계관만 바꾼다", () => {
    expect(switchWorldHref("/worlds/3/places", 3, 5)).toBe("/worlds/5/places");
    expect(switchWorldHref("/worlds/3/eras", 3, 5)).toBe("/worlds/5/eras");
  });

  it("타임라인에서는 타임라인으로 간다", () => {
    expect(switchWorldHref("/worlds/3", 3, 5)).toBe("/worlds/5");
  });

  it("메뉴 아래 더 깊은 주소는 그 메뉴의 첫 화면으로 간다", () => {
    // 다른 세계관에는 같은 번호의 공간이 없다.
    expect(switchWorldHref("/worlds/3/places/7", 3, 5)).toBe(
      "/worlds/5/places",
    );
  });

  it("어느 메뉴인지 모르면 타임라인으로 간다", () => {
    expect(switchWorldHref("/worlds/3/unknown", 3, 5)).toBe("/worlds/5");
    expect(switchWorldHref("/", 3, 5)).toBe("/worlds/5");
  });
});
