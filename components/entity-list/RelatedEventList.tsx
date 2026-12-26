import type { EventItem, EventSummary } from "@/lib/api/types";
import { formatDisplayTime } from "@/lib/timeline/display-time";

/** 인물·공간·기간 하나를 펼쳤을 때 나오는 사건 목록. */
export function RelatedEventList({
  events,
  isLoading,
  emptyText,
  onSelectEvent,
  allEvents,
}: {
  /** 아직 못 받았으면 undefined */
  events: EventSummary[] | undefined;
  isLoading: boolean;
  /** 사건이 하나도 없을 때 보여 줄 문장 */
  emptyText: string;
  onSelectEvent: (eventId: number) => void;
  /** 상위 기간 이름을 얻기 위한 전체 사건 목록 */
  allEvents: EventItem[];
}) {
  if (isLoading) {
    return <p className="mt-2 text-sm text-zinc-400">불러오는 중...</p>;
  }
  if (!events || events.length === 0) {
    return <p className="mt-2 text-sm text-zinc-400">{emptyText}</p>;
  }

  return (
    <ul className="mt-2 flex flex-col gap-1 border-t border-zinc-100 pt-2 dark:border-zinc-800">
      {events.map((ev) => (
        <li key={ev.id}>
          <button
            type="button"
            onClick={() => onSelectEvent(ev.id)}
            className="text-left text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            {formatDisplayTime(
              allEvents.find((e) => e.id === ev.id) ?? {
                era: null,
                displayTime: ev.displayTime,
              },
            )}{" "}
            · {ev.title}
          </button>
        </li>
      ))}
    </ul>
  );
}
