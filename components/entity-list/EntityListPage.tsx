"use client";

import { useState, type ComponentType } from "react";

import { EventFormModal } from "@/components/timeline/EventFormModal";
import { ListSearchBar } from "@/components/ui/ListSearchBar";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import {
  RichTextView,
  isEmptyRichText,
  richTextToPlainText,
} from "@/components/ui/RichTextEditor";
import type { EventItem, EventPlacement } from "@/lib/api/types";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import { useListSearch } from "@/lib/hooks/useListSearch";
import { useCharacters } from "@/lib/query/characters";
import { useEras } from "@/lib/query/eras";
import { useEvents } from "@/lib/query/events";
import { usePlaces } from "@/lib/query/places";
import { placementForDrop } from "@/lib/timeline/reorder";

/**
 * 항목의 DOM id 접두어. 사건 모달의 링크(#character-3, #place-2)가 이 id로 오므로
 * 아무 문자열이나 받지 않는다.
 */
export type EntityIdPrefix = "character" | "place" | "era";

/** 목록 화면이 다루는 항목. 인물·공간·기간이 모두 이 모양이다. */
export type ListEntity = {
  id: number;
  name: string;
  description: string | null;
  color: string;
};

/**
 * 목록 화면에 나오는 문구. 조사가 낱말마다 달라질 수 있어 조합하지 않고 통째로 받는다.
 */
export type EntityListLabels = {
  /** 화면 제목. 예: "인물" */
  title: string;
  /** 예: "+ 새 인물" */
  createButton: string;
  /** 예: "인물 이름 검색" */
  searchPlaceholder: string;
  /** 검색 결과 안내에 쓰는 이름. 예: "인물" */
  itemLabel: string;
  /** 예: "아직 등록된 인물이 없습니다." */
  empty: string;
  /** 예: "검색과 일치하는 인물이 없습니다." */
  noMatch: string;
  /** 사건 목록을 펼치는 버튼. 예: "등장 사건" */
  eventsButton: string;
};

/** 항목 하나를 펼쳤을 때 그 항목의 사건을 불러와 보여 주는 컴포넌트가 받는 값 */
export type EntityEventsProps = {
  worldId: number;
  entityId: number;
  onSelectEvent: (eventId: number) => void;
  /** 상위 기간 이름을 얻기 위한 전체 사건 목록 */
  allEvents: EventItem[];
};

/** 항목을 만들고 고치는 모달이 받는 값 */
export type EntityFormProps<T extends ListEntity> = {
  worldId: number;
  /** 고칠 대상. 새로 만들 때는 null */
  entity: T | null;
  existingCount: number;
  onClose: () => void;
};

/**
 * 인물·공간·시간 목록 화면의 공통 부분: 목록, 검색, 순서 변경, 설명·사건 펼침.
 *
 * 훅은 값으로 넘기지 않는 것이 React 규칙이라, 어떤 API를 부를지는 각 페이지가 정한다.
 * 페이지는 목록과 순서 변경 함수를 넘기고, 항목별 사건 조회와 저장·삭제는
 * 자기 훅을 부르는 컴포넌트(`Events`, `FormModal`)로 넘긴다.
 */
export function EntityListPage<T extends ListEntity>({
  worldId,
  idPrefix,
  labels,
  items,
  isLoading,
  reorder,
  Events,
  FormModal,
}: {
  worldId: number;
  idPrefix: EntityIdPrefix;
  labels: EntityListLabels;
  /** 아직 못 받았으면 undefined */
  items: T[] | undefined;
  isLoading: boolean;
  reorder: {
    move: (id: number, placement: EventPlacement) => void;
    isPending: boolean;
    isError: boolean;
  };
  Events: ComponentType<EntityEventsProps>;
  FormModal: ComponentType<EntityFormProps<T>>;
}) {
  // 사건 상세를 이 페이지에서 바로 열기 위해 전체 사건 목록과 공간·인물·기간이 필요하다.
  // 항목 상세 API가 주는 사건에는 공간·인물 관계가 빠져 있어 모달에 쓸 수 없다.
  const { data: events } = useEvents(worldId);
  const { data: places } = usePlaces(worldId);
  const { data: characters } = useCharacters(worldId);
  const { data: eras } = useEras(worldId);

  const [modalEntity, setModalEntity] = useState<T | "new" | null>(null);
  const [modalEvent, setModalEvent] = useState<EventItem | null>(null);
  // 설명 펼침과 사건 펼침은 서로 독립적으로 동작한다.
  const [descriptionId, setDescriptionId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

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

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {labels.title}
          </h1>
          <button
            type="button"
            onClick={() => setModalEntity("new")}
            className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {labels.createButton}
          </button>
        </div>

        {isLoading && <p className="text-sm text-zinc-500">불러오는 중...</p>}

        {items && items.length > 0 && (
          <ListSearchBar
            value={search.query}
            onChange={search.setQuery}
            placeholder={labels.searchPlaceholder}
            itemLabel={labels.itemLabel}
            isSearching={search.isSearching}
            resultCount={search.filtered.length}
          />
        )}

        {items?.length === 0 && (
          <p className="text-sm text-zinc-500">{labels.empty}</p>
        )}
        {search.isSearching && search.filtered.length === 0 && (
          <p className="text-sm text-zinc-500">{labels.noMatch}</p>
        )}

        <ul className="flex flex-col gap-2" {...drag.containerProps}>
          {search.filtered.map((item, index) => (
            <li
              key={item.id}
              id={`${idPrefix}-${item.id}`}
              {...drag.itemProps(item.id, index)}
              className={drag.draggingId === item.id ? "opacity-40" : ""}
            >
              {drag.showLineAt(index) && (
                <div className="mb-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
              )}

              <div className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 cursor-grab rounded-full active:cursor-grabbing"
                    style={{ backgroundColor: item.color }}
                    title="끌어서 순서 변경"
                  />
                  {/* 항목을 누르면 설명을 펼치고 접는다 */}
                  <button
                    type="button"
                    onClick={() =>
                      setDescriptionId(
                        descriptionId === item.id ? null : item.id,
                      )
                    }
                    aria-expanded={descriptionId === item.id}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">
                      {item.name}
                    </p>
                    {item.description && descriptionId !== item.id && (
                      <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500">
                        {richTextToPlainText(item.description)}
                      </p>
                    )}
                  </button>
                  <ReorderButtons drag={drag} id={item.id} label={item.name} />
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(expandedId === item.id ? null : item.id)
                    }
                    className="shrink-0 rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {labels.eventsButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalEntity(item)}
                    className="shrink-0 rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    수정
                  </button>
                </div>

                {descriptionId === item.id && (
                  <div className="mt-2 border-t border-zinc-100 pt-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                    {item.description && !isEmptyRichText(item.description) ? (
                      <RichTextView html={item.description} />
                    ) : (
                      <p className="text-zinc-400">설명이 없습니다.</p>
                    )}
                  </div>
                )}

                {expandedId === item.id && (
                  <Events
                    worldId={worldId}
                    entityId={item.id}
                    onSelectEvent={openEvent}
                    allEvents={events ?? []}
                  />
                )}
              </div>

              {index === search.filtered.length - 1 &&
                drag.showLineAt(search.filtered.length) && (
                  <div className="mt-1 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                )}
            </li>
          ))}
        </ul>
        <ReorderAnnouncer message={drag.announcement} />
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
