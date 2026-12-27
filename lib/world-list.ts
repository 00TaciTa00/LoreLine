import type { WorldCounts } from "@/lib/api/types";

/**
 * 세계관 목록 화면이 쓰는 계산. 화면과 떼어 두어 테스트할 수 있게 한다.
 */

/**
 * 안에 아무것도 없는 세계관인가.
 *
 * 사건 수만 보지 않는다. 사건은 없어도 인물이나 공간을 먼저 적어 둔
 * 세계관에 "아직 비어 있어요"라고 하면 거짓말이 된다.
 */
export function isWorldEmpty(counts: WorldCounts): boolean {
  return (
    counts.events === 0 &&
    counts.characters === 0 &&
    counts.places === 0 &&
    counts.eras === 0
  );
}

/** 목록 제목 아래 한 줄("작품 5개 · 사건 28개")에 쓰는 합계. */
export function summarizeWorlds(worlds: { counts: WorldCounts }[]): {
  worlds: number;
  events: number;
} {
  return {
    worlds: worlds.length,
    events: worlds.reduce((sum, w) => sum + w.counts.events, 0),
  };
}
