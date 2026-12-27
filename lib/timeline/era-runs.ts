import type { EventItem } from "@/lib/api/types";

import { NO_ERA_LABEL } from "./era-groups";

/** 전체 보기에서 같은 기간이 이어지는 한 구간 */
export type EraRun = {
  /**
   * 목록 key. 같은 기간이 떨어져 두 번 나올 수 있어 기간 id만으로는 겹친다.
   * 구간의 첫 사건 id를 쓴다.
   */
  key: string;
  name: string;
  /** 기간이 없는 구간은 색도 없다 */
  color: string | null;
  /** 이 구간의 첫 사건이 전체 목록에서 몇 번째인지 */
  startIndex: number;
  events: EventItem[];
};

/**
 * 순서대로 놓인 사건을, 기간이 바뀌는 자리에서 끊어 구간으로 나눈다.
 *
 * 전체 보기가 쓴다. 사건의 순서는 건드리지 않고 제목을 끼워 넣을 자리만
 * 정한다. 그래서 같은 기간이 떨어져 있으면 구간도 두 번 나온다.
 *
 * 기간별 보기(buildEraGroups)와의 차이가 이것이다. 그쪽은 기간이 축이라
 * 떨어진 사건을 한 구획에 모으고, 이쪽은 작중 순서가 축이라 모으지 않는다.
 *
 * @param events sort_key 오름차순 사건 목록
 */
export function buildEraRuns(events: EventItem[]): EraRun[] {
  const runs: EraRun[] = [];
  let currentEraId: number | null | undefined;

  events.forEach((event, index) => {
    const eraId = event.era?.id ?? null;

    if (runs.length === 0 || eraId !== currentEraId) {
      currentEraId = eraId;
      runs.push({
        key: `run-${event.id}`,
        name: event.era?.name ?? NO_ERA_LABEL,
        color: event.era?.color ?? null,
        startIndex: index,
        events: [],
      });
    }

    runs[runs.length - 1].events.push(event);
  });

  return runs;
}
