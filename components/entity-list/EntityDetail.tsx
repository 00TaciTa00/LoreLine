import Link from "next/link";

import { RichTextView, isEmptyRichText } from "@/components/ui/RichTextEditor";
import { formatDisplayTime } from "@/lib/timeline/display-time";
import type {
  EntityKind,
  EntityProfile,
  Tally,
} from "@/lib/timeline/entity-profile";

import type { EntityListLabels, ListEntity } from "./EntityListPage";

/**
 * 공간 하나 또는 인물 하나의 상세.
 *
 * 무엇을 보일지는 이미 계산된 요약(EntityProfile)으로 받는다. 여기서는
 * 그리기만 한다.
 */
export function EntityDetail({
  worldId,
  kind,
  labels,
  entity,
  profile,
  onEdit,
  onSelectEvent,
  onBack,
}: {
  worldId: number;
  kind: EntityKind;
  labels: EntityListLabels;
  entity: ListEntity;
  profile: EntityProfile;
  onEdit: () => void;
  onSelectEvent: (eventId: number) => void;
  /** 좁은 화면에서 목록으로 돌아간다 */
  onBack: () => void;
}) {
  const hasDescription =
    entity.description !== null && !isEmptyRichText(entity.description);

  return (
    <article aria-label={entity.name}>
      {/* 넓은 화면에서는 목록이 옆에 늘 보이므로 돌아갈 일이 없다. */}
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 mb-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm text-zinc-600 hover:bg-zinc-100 lg:hidden dark:text-zinc-400 dark:hover:bg-zinc-800"
      >
        <span aria-hidden="true">←</span> {labels.title} 목록
      </button>

      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 rounded-full"
          style={{ backgroundColor: entity.color }}
        />
        <h2 className="min-w-0 flex-1 text-[28px] leading-tight font-bold break-words text-zinc-900 dark:text-zinc-50">
          {entity.name}
        </h2>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-10 shrink-0 items-center rounded-lg border border-zinc-300 px-3.5 text-[13px] text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
        >
          수정
        </button>
      </div>

      {hasDescription ? (
        <div className="mt-4 text-sm text-zinc-700 dark:text-zinc-300">
          <RichTextView html={entity.description!} />
        </div>
      ) : (
        // 설명은 서식 있는 글이라 여기서 바로 쓰게 하지 않고 수정 창을 연다.
        <button
          type="button"
          onClick={onEdit}
          className="mt-4 block min-h-11 w-full rounded-lg border border-dashed border-zinc-300 px-3 py-2.5 text-left text-sm text-zinc-500 hover:border-zinc-500 hover:text-zinc-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-200"
        >
          설명을 적어보세요
        </button>
      )}

      <dl className="mt-5 mb-7 grid grid-cols-3 gap-2 sm:gap-3">
        <StatTile
          label={labels.eventsHeading}
          value={`${profile.events.length}건`}
        />
        <StatTile label="처음" value={profile.firstLabel ?? "—"} />
        <StatTile label="마지막" value={profile.lastLabel ?? "—"} />
      </dl>

      <div className="flex flex-wrap gap-x-10 gap-y-8">
        <section className="min-w-0 flex-[2_1_340px]">
          <h3 className="mb-3 text-sm font-bold text-zinc-900 dark:text-zinc-50">
            {labels.eventsHeading}
          </h3>
          {profile.events.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {labels.eventsEmpty}
            </p>
          ) : (
            // 세로선에 점을 찍은 작은 연표. 순서가 뜻이므로 ol이다.
            <ol className="ml-[5px] flex flex-col gap-3.5 border-l-2 border-zinc-200 pl-5 dark:border-zinc-800">
              {profile.events.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-[5px] -left-[27px] box-content h-2 w-2 rounded-full border-2 border-white bg-zinc-900 dark:border-zinc-950 dark:bg-zinc-50"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectEvent(event.id)}
                    className="group block w-full text-left"
                  >
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                      {formatDisplayTime(event)}
                    </span>
                    <span className="mt-px block text-[15px] font-bold text-zinc-900 group-hover:underline dark:text-zinc-50">
                      {event.title}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-zinc-600 dark:text-zinc-400">
                      {/* 공간이면 누가 있었는지, 인물이면 어디였는지 */}
                      {(kind === "place" ? event.characters : event.places)
                        .map((item) => item.name)
                        .join(", ")}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-6">
          <RelatedList
            heading={labels.charactersHeading}
            items={profile.characters}
            shape="round"
            hrefOf={(id) => `/worlds/${worldId}/characters?id=${id}`}
          />
          {kind === "place" ? (
            <RelatedList
              heading={labels.otherHeading}
              items={profile.eras}
              shape="square"
              hrefOf={(id) => `/worlds/${worldId}/eras#era-${id}`}
            />
          ) : (
            <RelatedList
              heading={labels.otherHeading}
              items={profile.places}
              shape="square"
              hrefOf={(id) => `/worlds/${worldId}/places?id=${id}`}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-[10px] bg-zinc-50 px-3 py-3 sm:px-4 sm:py-3.5 dark:bg-zinc-900">
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="mt-1 text-base font-bold break-words text-zinc-900 sm:text-xl dark:text-zinc-50">
        {value}
      </dd>
    </div>
  );
}

/** 함께 나온 인물·공간·기간과 그 횟수. 하나도 없으면 제목째 그리지 않는다. */
function RelatedList({
  heading,
  items,
  shape,
  hrefOf,
}: {
  heading: string;
  items: Tally<{ id: number; name: string; color: string }>[];
  /** 인물은 둥근 점, 공간·기간은 네모 점 */
  shape: "round" | "square";
  hrefOf: (id: number) => string;
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <h3 className="mb-2.5 text-sm font-bold text-zinc-900 dark:text-zinc-50">
        {heading}
      </h3>
      <ul>
        {items.map(({ item, count }) => (
          <li
            key={item.id}
            className="border-b border-zinc-100 dark:border-zinc-800"
          >
            <Link
              href={hrefOf(item.id)}
              className="flex min-h-9 items-center gap-2 py-[7px] text-sm text-zinc-900 hover:underline dark:text-zinc-50"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 ${shape === "round" ? "rounded-full" : "rounded-sm"}`}
                style={{ backgroundColor: item.color }}
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="shrink-0 text-[13px] text-zinc-600 dark:text-zinc-400">
                {count}건
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
