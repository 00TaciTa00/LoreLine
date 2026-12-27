import Link from "next/link";

import { DragHandle } from "@/components/ui/DragHandle";
import { RichTextView, isEmptyRichText } from "@/components/ui/RichTextEditor";
import { describeEraSpan, type EraSummary } from "@/lib/timeline/era-summary";

const OUTLINE_BUTTON =
  "inline-flex h-10 shrink-0 items-center rounded-lg border border-zinc-300 px-3.5 text-[13px] text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900";

/**
 * 시간 페이지의 기간 카드.
 *
 * 윗줄에 이름과 사건 수·범위, 아랫줄에 이 기간에서 쓰는 시점 라벨을 놓는다.
 * 사건 자체는 그리지 않는다. 사건은 타임라인에서 본다.
 */
export function EraCard({
  summary,
  timelineHref,
  onViewInTimeline,
  onEdit,
  draggable,
  reorderButtons,
}: {
  summary: EraSummary;
  /** "타임라인에서 보기"가 가는 곳 */
  timelineHref: string;
  /** 링크를 누를 때. 타임라인을 기간별 보기로 바꿔 두는 데 쓴다. */
  onViewInTimeline: () => void;
  onEdit: () => void;
  /** 지금 끌어서 옮길 수 있는지. 검색 중에는 못 옮긴다. */
  draggable: boolean;
  /** 한 칸씩 옮기는 ↑↓ 단추 */
  reorderButtons: React.ReactNode;
}) {
  const { era, labels } = summary;
  const hasDescription =
    era.description !== null && !isEmptyRichText(era.description);

  return (
    <section
      aria-label={era.name}
      className={`rounded-[14px] border border-zinc-200 bg-white px-4 py-4 sm:px-5 sm:py-[18px] dark:border-zinc-800 dark:bg-zinc-950 ${
        draggable ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <DragHandle className={draggable ? "" : "opacity-30"} />
        <span
          aria-hidden="true"
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: era.color }}
        />
        <div className="min-w-[160px] flex-1">
          <h2 className="text-lg font-bold break-words text-zinc-900 dark:text-zinc-50">
            {era.name}
          </h2>
          <p className="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">
            {describeEraSpan(summary)}
          </p>
        </div>
        {reorderButtons}
        <Link
          href={timelineHref}
          onClick={onViewInTimeline}
          className={OUTLINE_BUTTON}
        >
          타임라인에서 보기
        </Link>
        <button type="button" onClick={onEdit} className={OUTLINE_BUTTON}>
          수정
        </button>
      </div>

      {hasDescription && (
        <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          <RichTextView html={era.description!} />
        </div>
      )}

      <div className="mt-4 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
        {labels.length === 0 ? (
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
            아직 이 기간의 사건이 없습니다.
          </p>
        ) : (
          <ul
            aria-label={`${era.name}의 시점 라벨`}
            className="flex flex-wrap items-center gap-1.5"
          >
            {labels.map(({ label, count }) => (
              <li
                key={label}
                className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 py-[5px] text-[13px] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <span className="truncate">{label}</span>
                <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                  {count}
                  <span className="sr-only">건</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
