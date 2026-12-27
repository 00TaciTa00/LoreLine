import type { EventItem, EventPlacement } from "@/lib/api/types";

/**
 * 사건을 그 자리에 놓았을 때 바로 앞과 뒤에 올 사건.
 *
 * 사건 편집의 "작중 순서" 칸이 쓴다. 순서를 숫자로 보여 줄 수 없으므로
 * (sort_key는 뜻 없는 간격값이다) "무엇과 무엇 사이인가"로 보여 준다.
 * 자리를 고르는 즉시, 저장하기 전에 결과를 미리 볼 수 있다.
 *
 * 옮기는 사건 자신은 늘 빼고 센다. 서버가 자리를 정할 때도 그렇게 한다.
 *
 * @param events    sort_key 오름차순 사건 목록
 * @param eventId   옮기는 사건. 새로 만드는 중이면 null.
 * @param placement 놓을 자리. 없으면 "지금 그대로"이고, 새 사건은 맨 뒤다.
 */
export function placementNeighbors(
  events: EventItem[],
  eventId: number | null,
  placement: EventPlacement | undefined,
): { prev: EventItem | null; next: EventItem | null } {
  if (placement === undefined && eventId !== null) {
    const index = events.findIndex((e) => e.id === eventId);
    if (index === -1) return { prev: null, next: null };

    return {
      prev: events[index - 1] ?? null,
      next: events[index + 1] ?? null,
    };
  }

  const others = events.filter((e) => e.id !== eventId);

  if (placement === "first") {
    return { prev: null, next: others[0] ?? null };
  }

  if (placement === undefined || placement === "end") {
    return { prev: others[others.length - 1] ?? null, next: null };
  }

  const index = others.findIndex((e) => e.id === placement);
  if (index === -1) return { prev: null, next: null };

  return { prev: others[index], next: others[index + 1] ?? null };
}
