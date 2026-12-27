import type { Era, EventItem } from "@/lib/api/types";

import { NO_ERA_LABEL } from "./era-groups";

/** 한 기간에서 쓰는 시점 라벨 하나와, 그 라벨을 쓰는 사건 수 */
export type EraLabelCount = {
  label: string;
  count: number;
};

/** 시간 페이지의 기간 카드 하나에 적을 내용 */
export type EraSummary = {
  era: Era;
  eventCount: number;
  /** 작중 순서로 첫 사건의 시점 라벨. 사건이 없으면 null. */
  firstLabel: string | null;
  /** 작중 순서로 마지막 사건의 시점 라벨. 사건이 없으면 null. */
  lastLabel: string | null;
  /** 처음 나온 순서대로 */
  labels: EraLabelCount[];
};

export type ErasSummary = {
  /** 받은 기간 순서 그대로. 사건이 없는 기간도 들어 있다. */
  eras: EraSummary[];
  /** 기간이 없거나, 목록에 없는 기간을 가리키는 사건 수 */
  unassignedCount: number;
  totalCount: number;
};

/** 비중 막대의 조각 하나 */
export type EraShare = {
  key: string;
  name: string;
  /** 기간 없음 조각은 색이 없다 */
  color: string | null;
  count: number;
};

/**
 * 기간마다 사건이 몇 건인지, 어느 시점에서 어느 시점까지인지, 어떤 시점
 * 라벨을 몇 번 쓰는지 센다.
 *
 * buildEraGroups와 묶는 법은 같지만(떨어져 있어도 한 기간으로 모은다)
 * 사건 자체는 들고 다니지 않는다. 시간 페이지는 사건을 그리지 않고 수만 쓴다.
 *
 * 마지막 시점을 라벨 목록의 끝이 아니라 마지막 사건에서 얻는 이유: 같은
 * 라벨이 떨어져 다시 나오면(봄, 가을, 봄) 둘이 달라진다.
 *
 * @param events sort_key 오름차순 사건 목록
 * @param eras   시간 탭 순서대로 정렬된 기간 목록
 */
export function summarizeEras(events: EventItem[], eras: Era[]): ErasSummary {
  const byId = new Map<number, EraSummary>();
  for (const era of eras) {
    byId.set(era.id, {
      era,
      eventCount: 0,
      firstLabel: null,
      lastLabel: null,
      labels: [],
    });
  }

  let unassignedCount = 0;

  for (const event of events) {
    const summary = event.era ? byId.get(event.era.id) : undefined;
    if (!summary) {
      // 지워진 기간을 가리키는 사건도 여기로 온다. 넣을 카드가 없다.
      unassignedCount += 1;
      continue;
    }

    summary.eventCount += 1;
    summary.firstLabel ??= event.displayTime;
    summary.lastLabel = event.displayTime;

    const label = summary.labels.find((l) => l.label === event.displayTime);
    if (label) label.count += 1;
    else summary.labels.push({ label: event.displayTime, count: 1 });
  }

  return {
    eras: eras.map((era) => byId.get(era.id)!),
    unassignedCount,
    totalCount: events.length,
  };
}

/**
 * 비중 막대의 조각들. 사건 수가 곧 너비의 비율이다.
 *
 * 사건이 없는 기간은 뺀다(너비가 0이라 이름만 남는다). 기간이 없는 사건은
 * 맨 뒤에 색 없는 조각으로 둔다. 빼면 막대가 "연표 전체"가 아니게 된다.
 */
export function eraShares(summary: ErasSummary): EraShare[] {
  const shares: EraShare[] = summary.eras
    .filter((s) => s.eventCount > 0)
    .map((s) => ({
      key: String(s.era.id),
      name: s.era.name,
      color: s.era.color,
      count: s.eventCount,
    }));

  if (summary.unassignedCount > 0) {
    shares.push({
      key: "none",
      name: NO_ERA_LABEL,
      color: null,
      count: summary.unassignedCount,
    });
  }

  return shares;
}

/** 기간 카드의 둘째 줄. 예: "사건 6건 · 건국 원년 → 즉위 12년" */
export function describeEraSpan(summary: EraSummary): string {
  const count = `사건 ${summary.eventCount}건`;
  if (summary.firstLabel === null || summary.lastLabel === null) return count;
  if (summary.firstLabel === summary.lastLabel) {
    return `${count} · ${summary.firstLabel}`;
  }
  return `${count} · ${summary.firstLabel} → ${summary.lastLabel}`;
}
