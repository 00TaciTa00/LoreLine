"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";

import { EventFormModal } from "@/components/timeline/EventForm";
import { ListSearchBar } from "@/components/ui/ListSearchBar";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import type { EventItem, EventPlacement } from "@/lib/api/types";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import { useListSearch } from "@/lib/hooks/useListSearch";
import { useCharacters } from "@/lib/query/characters";
import { useEras } from "@/lib/query/eras";
import { useEvents } from "@/lib/query/events";
import { usePlaces } from "@/lib/query/places";
import {
  buildEntityProfile,
  presenceTicks,
  type EntityKind,
} from "@/lib/timeline/entity-profile";
import { placementForDrop } from "@/lib/timeline/reorder";

import { EntityDetail } from "./EntityDetail";

/** 폼의 이름 칸 id 접두어. 예: "character" → "character-name" */
export type EntityIdPrefix = "character" | "place" | "era";

/** 목록 화면이 다루는 항목. 인물·공간·기간이 모두 이 모양이다. */
export type ListEntity = {
  id: number;
  name: string;
  description: string | null;
  color: string;
};

/**
 * 화면에 나오는 문구. 조사가 낱말마다 달라질 수 있어 조합하지 않고 통째로 받는다.
 */
export type EntityListLabels = {
  /** 화면 제목. 예: "인물" */
  title: string;
  /** 예: "+ 새 인물" */
  createButton: string;
  /** 검색칸의 낭독용 이름에 쓴다. 예: "인물" */
  itemLabel: string;
  /** 예: "아직 등록된 인물이 없습니다." */
  empty: string;
  /** 예: "검색과 일치하는 인물이 없습니다." */
  noMatch: string;
  /** 상세의 사건 수 칸과 사건 연표의 제목. 예: "등장 사건" */
  eventsHeading: string;
  /** 예: "이 인물이 등장하는 사건이 없습니다." */
  eventsEmpty: string;
  /** 예: 공간이면 "이곳에 온 인물", 인물이면 "함께 등장한 인물" */
  charactersHeading: string;
  /** 예: 공간이면 "기간", 인물이면 "머문 공간" */
  otherHeading: string;
};

/** 항목을 만들고 고치는 모달이 받는 값 */
export type EntityFormProps<T extends ListEntity> = {
  worldId: number;
  /** 고칠 대상. 새로 만들 때는 null */
  entity: T | null;
  existingCount: number;
  onClose: () => void;
};

type EntityListPageProps<T extends ListEntity> = {
  worldId: number;
  kind: EntityKind;
  labels: EntityListLabels;
  /** 아직 못 받았으면 undefined */
  items: T[] | undefined;
  isLoading: boolean;
  reorder: {
    move: (id: number, placement: EventPlacement) => void;
    isPending: boolean;
    isError: boolean;
  };
  FormModal: ComponentType<EntityFormProps<T>>;
};

/** 목록과 상세를 나란히 놓는 너비. Tailwind의 lg와 같아야 한다. */
const WIDE_SCREEN = "(min-width: 1024px)";

/**
 * 공간·인물 페이지의 공통 부분: 왼쪽에 목록, 오른쪽에 고른 항목의 상세.
 *
 * 훅은 값으로 넘기지 않는 것이 React 규칙이라, 어떤 API를 부를지는 각 페이지가
 * 정한다. 페이지는 목록과 순서 변경 함수를 넘기고, 저장·삭제는 자기 훅을 부르는
 * 컴포넌트(`FormModal`)로 넘긴다.
 *
 * 고른 항목은 주소(?id=3)에 둔다. 사건 편집의 공간·인물 칩이나 다른 항목의
 * 상세에서 이 항목으로 바로 올 수 있어야 해서다. 주소를 읽는 컴포넌트는
 * Suspense 안에 있어야 한다(Next의 useSearchParams 규칙).
 */
export function EntityListPage<T extends ListEntity>(
  props: EntityListPageProps<T>,
) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
          불러오는 중...
        </div>
      }
    >
      <EntityListView {...props} />
    </Suspense>
  );
}

function EntityListView<T extends ListEntity>({
  worldId,
  kind,
  labels,
  items,
  isLoading,
  reorder,
  FormModal,
}: EntityListPageProps<T>) {
  // 눈금 막대와 상세는 사건 목록에서 계산한다. 사건 수정 창에는 공간·인물·기간
  // 선택지도 필요하다.
  const { data: events, isLoading: eventsLoading } = useEvents(worldId);
  const { data: places } = usePlaces(worldId);
  const { data: characters } = useCharacters(worldId);
  const { data: eras } = useEras(worldId);

  const [modalEntity, setModalEntity] = useState<T | "new" | null>(null);
  const [modalEvent, setModalEvent] = useState<EventItem | null>(null);

  const pathname = usePathname();
  const idParam = Number(useSearchParams().get("id"));

  // 주소가 가리키는 항목. 없는 id(지워진 항목 등)면 고르지 않은 것으로 본다.
  const explicit = items?.find((item) => item.id === idParam) ?? null;
  // 넓은 화면에서는 상세 자리가 늘 있으므로, 고르지 않았으면 첫 항목을 보인다.
  const selected = explicit ?? items?.[0] ?? null;

  const detailRef = useRef<HTMLDivElement>(null);
  /** 화면이 바뀐 뒤 포커스를 둘 곳. 좁은 화면에서만 쓴다. */
  const pendingFocus = useRef<"detail" | { row: number } | null>(null);

  // 좁은 화면에서는 목록과 상세가 서로를 대신한다. 누른 단추가 화면에서
  // 사라지므로 포커스를 새로 보이는 쪽으로 옮긴다.
  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === "detail") {
      detailRef.current?.focus();
    } else if (target) {
      document
        .getElementById(`${kind}-${target.row}`)
        ?.querySelector("button")
        ?.focus();
    }
  }, [explicit?.id, kind]);

  function select(id: number) {
    const url = `${pathname}?id=${id}`;
    if (window.matchMedia(WIDE_SCREEN).matches) {
      // 고를 때마다 방문 기록이 쌓이면 뒤로 가기가 이 페이지를 못 벗어난다.
      window.history.replaceState(null, "", url);
    } else {
      // 좁은 화면에서는 목록 → 상세가 화면 이동이다. 뒤로 가면 목록이어야 한다.
      pendingFocus.current = "detail";
      window.history.pushState(null, "", url);
    }
  }

  function backToList() {
    if (explicit) pendingFocus.current = { row: explicit.id };
    window.history.replaceState(null, "", pathname);
  }

  function openEvent(eventId: number) {
    const found = events?.find((e) => e.id === eventId);
    if (found) setModalEvent(found);
  }

  const search = useListSearch(items ?? []);

  const drag = useDragReorder(
    search.filtered.map((item) => item.id),
    (id, toIndex) => {
      const placement = placementForDrop(items ?? [], id, toIndex);
      if (placement === null) return;
      reorder.move(id, placement);
    },
    // 걸러진 목록에서 끌면 숨은 항목 사이 어디에 놓였는지 알 수 없다.
    {
      enabled: !search.isSearching,
      busy: reorder.isPending,
      failed: reorder.isError,
      labelOf: (id) => items?.find((item) => item.id === id)?.name ?? "",
    },
  );

  // 사건을 아직 못 받았는데 그리면 모든 항목이 "0건"으로 잠깐 보인다.
  const ready = items !== undefined && events !== undefined;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <section
        aria-label={`${labels.title} 목록`}
        className={`${
          explicit ? "hidden lg:block" : "block"
        } w-full overflow-y-auto px-4 pt-4 pb-10 lg:w-[340px] lg:shrink-0 lg:border-r lg:border-zinc-200 lg:px-5 lg:pt-6 xl:w-[400px] dark:lg:border-zinc-800`}
      >
        <div className="mb-3.5 flex items-center gap-3">
          <h1 className="min-w-0 flex-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {labels.title}
          </h1>
          <button
            type="button"
            onClick={() => setModalEntity("new")}
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-zinc-900 px-3.5 text-[13px] font-bold text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {labels.createButton}
          </button>
        </div>

        {(isLoading || eventsLoading) && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            불러오는 중...
          </p>
        )}

        {ready && items.length === 0 && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {labels.empty}
          </p>
        )}

        {ready && items.length > 0 && (
          <>
            <div className="mb-3">
              <ListSearchBar
                value={search.query}
                onChange={search.setQuery}
                itemLabel={labels.itemLabel}
                isSearching={search.isSearching}
                resultCount={search.filtered.length}
                showReorderHint={false}
              />
            </div>

            {search.isSearching && search.filtered.length === 0 && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {labels.noMatch}
              </p>
            )}

            <ul className="flex flex-col gap-2" {...drag.containerProps}>
              {search.filtered.map((item, index) => {
                const ticks = presenceTicks(events, kind, item.id);
                const count = ticks.filter(Boolean).length;

                // 주소로 고른 항목은 어느 너비에서나, 기본으로 보이는 첫
                // 항목은 상세가 옆에 있는 넓은 화면에서만 고른 것으로 그린다.
                const boxStyle =
                  item.id === explicit?.id
                    ? "border-zinc-900 bg-zinc-100 dark:border-zinc-50 dark:bg-zinc-800"
                    : item.id === selected?.id
                      ? "border-zinc-200 lg:border-zinc-900 lg:bg-zinc-100 dark:border-zinc-800 dark:lg:border-zinc-50 dark:lg:bg-zinc-800"
                      : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900";

                return (
                  <li
                    key={item.id}
                    id={`${kind}-${item.id}`}
                    {...drag.itemProps(item.id, index)}
                    className={drag.draggingId === item.id ? "opacity-40" : ""}
                  >
                    {drag.showLineAt(index) && (
                      <div className="mb-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                    )}

                    <div
                      className={`flex items-stretch rounded-[10px] border ${boxStyle}`}
                    >
                      <button
                        type="button"
                        onClick={() => select(item.id)}
                        aria-current={
                          item.id === selected?.id ? "true" : undefined
                        }
                        className="flex min-w-0 flex-1 items-center gap-2.5 py-3 pl-3.5 text-left"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold text-zinc-900 dark:text-zinc-50">
                            {item.name}
                          </span>
                          <PresenceBar ticks={ticks} color={item.color} />
                        </span>
                        <span className="shrink-0 text-[13px] text-zinc-600 dark:text-zinc-400">
                          {count}건
                        </span>
                      </button>
                      <span className="flex items-center px-1.5">
                        <ReorderButtons
                          drag={drag}
                          id={item.id}
                          label={item.name}
                          layout="column"
                        />
                      </span>
                    </div>

                    {index === search.filtered.length - 1 &&
                      drag.showLineAt(search.filtered.length) && (
                        <div className="mt-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                      )}
                  </li>
                );
              })}
            </ul>
            <ReorderAnnouncer message={drag.announcement} />

            <p className="mx-0.5 mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              막대는 타임라인 순서에서 등장한 위치입니다.
              {/* 문장 가운데서 줄이 갈리지 않게 한 줄씩 둔다. */}
              <span className="block">
                {search.isSearching
                  ? "검색 중에는 순서를 바꿀 수 없습니다."
                  : "끌거나 ↑↓로 순서를 바꿉니다."}
              </span>
            </p>
          </>
        )}
      </section>

      <div
        ref={detailRef}
        tabIndex={-1}
        className={`${
          explicit ? "block" : "hidden lg:block"
        } min-w-0 flex-1 overflow-y-auto px-4 pt-2 pb-10 outline-none lg:px-10 lg:pt-7`}
      >
        {ready && selected && (
          <EntityDetail
            // 항목이 바뀌면 스크롤 위치 같은 것이 앞 항목의 것으로 남지 않게 한다.
            key={selected.id}
            worldId={worldId}
            kind={kind}
            labels={labels}
            entity={selected}
            profile={buildEntityProfile(events, kind, selected.id)}
            onEdit={() => setModalEntity(selected)}
            onSelectEvent={openEvent}
            onBack={backToList}
          />
        )}
      </div>

      {modalEntity && (
        <FormModal
          worldId={worldId}
          entity={modalEntity === "new" ? null : modalEntity}
          existingCount={items?.length ?? 0}
          onClose={() => setModalEntity(null)}
        />
      )}

      {modalEvent && (
        <EventFormModal
          worldId={worldId}
          event={modalEvent}
          places={places ?? []}
          characters={characters ?? []}
          eras={eras ?? []}
          events={events ?? []}
          onClose={() => setModalEvent(null)}
        />
      )}
    </div>
  );
}

/**
 * 타임라인의 사건마다 눈금 하나. 이 항목이 등장한 사건만 색을 칠한다.
 *
 * 꾸밈이다. 뜻(몇 건인지)은 옆의 숫자가 말한다.
 */
function PresenceBar({ ticks, color }: { ticks: boolean[]; color: string }) {
  if (ticks.length === 0) return null;

  // 사건이 많으면 틈만으로 칸이 넘친다. 틈을 줄여 한 줄에 담는다.
  const gap =
    ticks.length <= 40 ? "gap-[3px]" : ticks.length <= 100 ? "gap-px" : "gap-0";

  return (
    <span aria-hidden="true" className={`mt-[7px] flex ${gap}`}>
      {ticks.map((on, index) => (
        <span
          key={index}
          className="h-[5px] min-w-0 flex-1 rounded-sm bg-zinc-200 dark:bg-zinc-700"
          style={on ? { backgroundColor: color } : undefined}
        />
      ))}
    </span>
  );
}
