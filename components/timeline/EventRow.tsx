import type { EventItem } from "@/lib/api/types";
import { EntityChip } from "@/components/ui/EntityChip";

/**
 * 사건 목록(전체 보기, 기간별 보기)이 함께 쓰는 조각들.
 *
 * 넓은 화면에서는 테두리 하나 안에 한 줄짜리 행이 쌓이고, 좁은 화면에서는
 * 사건마다 카드가 된다. 두 모양을 DOM 하나로 그리고 CSS만 바꾼다. 화면
 * 너비에 따라 다른 컴포넌트를 그리면 서버가 그린 것과 브라우저가 그린 것이
 * 어긋난다(서버는 화면 너비를 모른다).
 */

/** 구획 제목: 색 점, 기간 이름, 건수 */
export function EraHeading({
  name,
  color,
  count,
}: {
  name: string;
  /** 기간이 없는 구획은 null. 회색 점으로 그린다. */
  color: string | null;
  count: number;
}) {
  return (
    <h2 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-zinc-900 dark:text-zinc-50">
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-600"
        style={color ? { backgroundColor: color } : undefined}
      />
      {name}
      <span className="font-normal text-zinc-500 dark:text-zinc-400">
        {count}건
      </span>
    </h2>
  );
}

/** 행들을 담는 목록. 넓은 화면에서만 테두리 하나로 묶는다. */
export function EventRowList({ children }: { children: React.ReactNode }) {
  return (
    <ul className="flex flex-col gap-2 md:gap-0 md:overflow-hidden md:rounded-xl md:border md:border-zinc-200 dark:md:border-zinc-800">
      {children}
    </ul>
  );
}

/**
 * 행 하나의 자리. 좁은 화면에서는 이것이 카드의 테두리가 되고, 넓은
 * 화면에서는 아래쪽 구분선만 남는다. 끌기 속성은 여기에 붙인다.
 */
export function EventRowItem({
  className = "",
  selected = false,
  ...props
}: React.ComponentProps<"li"> & {
  /**
   * 지금 옆 패널에서 고치고 있는 사건인지. 바탕색을 행 버튼이 아니라 여기에
   * 칠한다. 옆에 붙는 옮기기 버튼 자리까지 한 줄로 칠해져야 해서다.
   */
  selected?: boolean;
}) {
  return (
    <li
      {...props}
      className={`overflow-hidden rounded-xl border border-zinc-200 md:rounded-none md:border-x-0 md:border-t-0 md:border-zinc-100 md:last:border-b-0 dark:border-zinc-800 dark:md:border-zinc-800/60 ${
        selected ? "bg-zinc-100 dark:bg-zinc-800" : ""
      } ${className}`}
    />
  );
}

/** 끌어서 옮길 수 있다는 표시(점 여섯 개). 넓은 화면에서만 보인다. */
function DragHandle() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="18"
      viewBox="0 0 14 18"
      fill="currentColor"
      className="hidden text-zinc-400 [grid-area:handle] md:block dark:text-zinc-600"
    >
      <circle cx="4" cy="4" r="1.5" />
      <circle cx="10" cy="4" r="1.5" />
      <circle cx="4" cy="9" r="1.5" />
      <circle cx="10" cy="9" r="1.5" />
      <circle cx="4" cy="14" r="1.5" />
      <circle cx="10" cy="14" r="1.5" />
    </svg>
  );
}

// 칸 배치. 좁은 화면: 제목과 시점이 한 줄, 그 아래 칩.
// 넓은 화면: (손잡이) · 시점 · 제목과 칩.
// Tailwind가 클래스를 찾을 수 있게 문자열을 잘라 붙이지 않고 통째로 둔다.
const NARROW_LAYOUT =
  "grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 [grid-template-areas:'title_time'_'chips_chips']";
const WIDE_LAYOUT_WITH_HANDLE =
  "md:grid-cols-[auto_84px_minmax(0,1fr)] md:items-center md:gap-x-3 md:[grid-template-areas:'handle_time_title'_'handle_time_chips']";
const WIDE_LAYOUT =
  "md:grid-cols-[84px_minmax(0,1fr)] md:items-center md:gap-x-3 md:[grid-template-areas:'time_title'_'time_chips']";

/**
 * 사건 한 건. 누르면 그 사건을 연다.
 *
 * 전체가 버튼이라 안에 다른 버튼(옮기기 등)을 넣을 수 없다. 그런 것은
 * EventRowItem 안에 형제로 둔다.
 */
export function EventRow({
  event,
  onSelect,
  draggable = false,
  selected = false,
}: {
  event: EventItem;
  onSelect: () => void;
  /** 끌어서 옮길 수 있는 목록이면 손잡이를 보이고 커서를 바꾼다 */
  draggable?: boolean;
  /** 지금 옆 패널에서 고치고 있는 사건인지 */
  selected?: boolean;
}) {
  const hasChips = event.places.length > 0 || event.characters.length > 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      // 고른 행은 바탕색(EventRowItem이 칠한다)으로만 달라 보인다.
      // 화면 낭독기에는 따로 알린다.
      aria-current={selected ? "true" : undefined}
      className={`grid w-full min-w-0 flex-1 px-3.5 py-3 text-left ${
        selected ? "" : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
      } ${NARROW_LAYOUT} ${
        draggable
          ? `${WIDE_LAYOUT_WITH_HANDLE} md:cursor-grab md:active:cursor-grabbing`
          : WIDE_LAYOUT
      }`}
    >
      {draggable && <DragHandle />}

      {/* 구획 제목이 기간을 말하므로 여기서는 시점 라벨만 적는다 */}
      <span className="text-xs text-zinc-600 [grid-area:time] md:text-[13px] dark:text-zinc-400">
        {event.displayTime}
      </span>

      <span className="text-base font-bold break-words text-zinc-900 [grid-area:title] md:text-[15px] dark:text-zinc-50">
        {event.title}
      </span>

      {hasChips && (
        <span className="mt-2 flex flex-wrap gap-1.5 [grid-area:chips] md:mt-1.5">
          {event.places.map((p) => (
            <EntityChip key={`place-${p.id}`} kind="place" name={p.name} />
          ))}
          {event.characters.map((c) => (
            <EntityChip
              key={`character-${c.id}`}
              kind="character"
              name={c.name}
              color={c.color}
            />
          ))}
        </span>
      )}
    </button>
  );
}
