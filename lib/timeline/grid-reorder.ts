import type { EventPlacement } from "@/lib/api/types";

import type { GridRow } from "./grid";
import { placementForDrop } from "./reorder";

/**
 * 격자에서 카드를 세로로 끌어 옮겼을 때의 placement를 계산한다.
 *
 * 격자는 행이 시간, 열이 공간·인물이다. 그래서 **세로 이동만 순서 변경으로
 * 본다.** 다른 열로 끄는 것은 "순서를 바꾼다"는 뜻인지 "공간·인물을 바꾼다"는
 * 뜻인지 알 수 없고, 한 사건이 여러 공간에 걸쳐 있을 수도 있어 해석이 갈린다.
 * 어느 열에 놓든 그 행 위치로만 옮긴다.
 *
 * @param gapIndex 행 사이의 틈. 0이면 첫 행 앞, rows.length면 마지막 행 뒤.
 * @returns 서버로 보낼 placement. 제자리면 null.
 *
 * NOTE: 열 필터로 숨긴 사건은 rows에 없다. 그래서 "이 사건 뒤"는 화면에 보이는
 * 것들 기준이며, 숨겨진 사건 사이의 정확한 위치까지는 지정하지 못한다.
 * 최종 sort_key는 서버가 전체 사건을 보고 정한다.
 */
export function placementForRowDrop(
  rows: GridRow[],
  eventId: number,
  gapIndex: number,
): EventPlacement | null {
  // 행을 펼쳐 시간순 사건 목록으로 만든다.
  const flat = rows.flatMap((row) => row.events);

  const fromIndex = flat.findIndex((e) => e.id === eventId);
  if (fromIndex === -1) return null;

  // 틈 앞에 놓인 사건 수 = 삽입될 자리(끌던 항목 포함 기준)
  const clampedGap = Math.max(0, Math.min(gapIndex, rows.length));
  let rawIndex = 0;
  for (let i = 0; i < clampedGap; i++) {
    rawIndex += rows[i].events.length;
  }

  // 끌던 항목을 빼고 나면 뒤쪽 자리는 하나씩 당겨진다.
  const toIndex = fromIndex < rawIndex ? rawIndex - 1 : rawIndex;

  return placementForDrop(flat, eventId, toIndex);
}

/**
 * 펼친 행 안에서 사건을 옮겼을 때의 placement를 계산한다.
 *
 * 같은 하위 기간의 사건은 한 행에 묶이고, 행을 펼치면 작중 순서대로 위에서
 * 아래로 늘어선다(#50). 그 안에서 자리를 바꾸는 것은 타임라인 전체로 보면
 * 그 시각 안의 순서만 바꾸는 일이어야 한다.
 *
 * @param toIndex 옮기는 사건을 뺀 **그 행의** 목록에서 삽입될 자리. 0이면 행의
 *   맨 앞. 끌기·버튼 공통 훅(useDragReorder)이 넘기는 값과 같은 약속이다.
 * @param allEvents 화면에 안 보이는 것까지 포함한 전체 사건 (sort_key 오름차순)
 * @returns 서버로 보낼 placement. 제자리거나, 그 행에 없는 사건이면 null.
 *
 * 그 행에 없는 사건은 받지 않는다. 다른 시각의 사건을 행 한가운데로 넣으면
 * 같은 시각의 행이 둘로 쪼개진다. 행을 넘나드는 이동은 placementForRowDrop이
 * 행 사이 틈으로만 받는다.
 *
 * 행의 맨 앞으로 옮길 때만 전체 목록을 본다. 격자에는 숨긴 열의 사건이나
 * 공간·인물이 없는 사건이 빠져 있어서, 화면의 "앞 행 마지막 사건 뒤"로 보내면
 * 그 사이에 낀 안 보이는 사건들을 건너뛰어 다른 시각으로 넘어갈 수 있다.
 * 그래서 **이 행의 첫 사건 바로 앞**을 전체 목록에서 찾는다. 그 자리는 언제나
 * 같은 시각에 붙어 있다.
 *
 * 행을 벗어난 자리는 행의 끝으로 보정한다. 같은 시각의 숨은 사건과의 앞뒤까지는
 * 지정하지 못한다(placementForRowDrop과 같은 한계).
 */
export function placementForInRowDrop(
  rows: GridRow[],
  rowIndex: number,
  eventId: number,
  toIndex: number,
  allEvents: { id: number }[],
): EventPlacement | null {
  const row = rows[rowIndex];
  if (!row) return null;

  const fromIndex = row.events.findIndex((e) => e.id === eventId);
  if (fromIndex === -1) return null;

  const rest = row.events.filter((e) => e.id !== eventId);
  const clamped = Math.max(0, Math.min(toIndex, rest.length));

  // 제자리. 옮길 상대가 없는 행(사건 하나)도 여기서 걸린다.
  if (clamped === fromIndex) return null;

  // 행 안의 다른 사건 뒤로 가는 경우는 그 사건만 알면 된다.
  if (clamped > 0) return rest[clamped - 1].id;

  // 행의 맨 앞: 지금 첫 사건의 바로 앞 사건을 전체 목록에서 찾는다.
  const others = allEvents.filter((e) => e.id !== eventId);
  const firstIndex = others.findIndex((e) => e.id === rest[0].id);
  if (firstIndex === -1) return null;

  return firstIndex === 0 ? "first" : others[firstIndex - 1].id;
}
