"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  EntityFormModal,
  type EntityFormLabels,
} from "@/components/entity-list/EntityFormModal";
import { EraCard } from "@/components/eras/EraCard";
import { EraShareBar } from "@/components/eras/EraShareBar";
import { ListSearchBar } from "@/components/ui/ListSearchBar";
import {
  ReorderAnnouncer,
  ReorderButtons,
} from "@/components/ui/ReorderButtons";
import type { Era } from "@/lib/api/types";
import { useDragReorder } from "@/lib/hooks/useDragReorder";
import { useListSearch } from "@/lib/hooks/useListSearch";
import {
  useCreateEra,
  useDeleteEra,
  useEras,
  useReorderEra,
  useUpdateEra,
} from "@/lib/query/eras";
import { useEvents } from "@/lib/query/events";
import { eraShares, summarizeEras } from "@/lib/timeline/era-summary";
import { placementForDrop } from "@/lib/timeline/reorder";
import { useTimelineViewStore } from "@/store/useTimelineViewStore";

// 화면 제목은 "시간"이지만 항목 하나하나는 "기간"이라고 부른다.
// 삭제 확인 문구만 예전부터 "시간"이다. 바꾸면 화면 문구가 바뀌므로 따로 다룬다.
const FORM_LABELS: EntityFormLabels = {
  createTitle: "새 기간",
  editTitle: "기간 수정",
  nameLabel: "기간 이름",
  descriptionPlaceholder: "이 기간이 어떤 시대인지 적어보세요 (선택)",
  deleteConfirm: (name) => `"${name}" 시간을 삭제할까요?`,
};

/**
 * 시간 페이지. 기간을 만들고 순서를 정하는 곳이자, 기간마다 사건이 얼마나
 * 있고 어떤 시점 라벨을 쓰는지 한눈에 보는 곳이다.
 *
 * 공간·인물과 달리 공통 목록(EntityListPage)을 쓰지 않는다. 기간은 사건을
 * 하나씩 펼쳐 보는 대상이 아니라 연표를 나누는 구획이라, 사건 목록 대신
 * 수와 범위를 보인다. 사건은 "타임라인에서 보기"로 가서 본다.
 */
export default function ErasPage() {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  const { data: eras, isLoading: erasLoading } = useEras(worldId);
  const { data: events, isLoading: eventsLoading } = useEvents(worldId);
  const reorderEra = useReorderEra(worldId);
  const setViewMode = useTimelineViewStore((state) => state.setViewMode);

  const [modalEra, setModalEra] = useState<Era | "new" | null>(null);

  const search = useListSearch(eras ?? []);

  const drag = useDragReorder(
    search.filtered.map((era) => era.id),
    (id, toIndex) => {
      const placement = placementForDrop(eras ?? [], id, toIndex);
      if (placement === null) return;
      reorderEra.mutate({ eraId: id, placement });
    },
    // 걸러진 목록에서 끌면 숨은 항목 사이 어디에 놓였는지 알 수 없다.
    {
      enabled: !search.isSearching,
      busy: reorderEra.isPending,
      failed: reorderEra.isError,
      labelOf: (id) => eras?.find((era) => era.id === id)?.name ?? "",
    },
  );

  // 사건을 아직 못 받았는데 카드를 그리면 모든 기간이 "사건 0건"으로 잠깐
  // 보인다. 둘 다 올 때까지 기다린다.
  const isLoading = erasLoading || eventsLoading;
  const ready = eras !== undefined && events !== undefined;

  // 인물·공간 상세와 전체 검색은 주소 끝에 #era-<id>를 붙여 보낸다. 그 카드가
  // 보이게 스크롤한다. 카드는 자료를 받은 뒤에야 생기고, 스크롤되는 것도
  // 문서가 아니라 안쪽 상자라서 브라우저가 알아서 가 주지 않는다.
  useEffect(() => {
    if (!ready) return;
    const id = window.location.hash.slice(1);
    if (!id.startsWith("era-")) return;

    document.getElementById(id)?.scrollIntoView({ block: "start" });
    // 한 번 쓴 표시는 뗀다. 남겨 두면 새로고침할 때마다 다시 그 카드로 튄다.
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  }, [ready]);

  const summary = summarizeEras(events ?? [], eras ?? []);
  const summaryOf = new Map(summary.eras.map((s) => [s.era.id, s]));
  const shares = eraShares(summary);

  return (
    // relative: 카드 안의 sr-only(position:absolute)가 이 스크롤 상자를
    // 빠져나가 문서를 늘리지 않게 한다.
    <div className="relative flex-1 overflow-y-auto px-4 pt-4 pb-10 md:px-10 md:pt-6">
      <div className="max-w-[920px]">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <h1 className="flex-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            시간
          </h1>
          {/* 좁은 화면에서는 검색칸이 아랫줄로 내려가 한 줄을 다 쓴다. */}
          {ready && eras.length > 0 && (
            <div className="order-last w-full sm:order-none sm:w-[220px]">
              <ListSearchBar
                value={search.query}
                onChange={search.setQuery}
                itemLabel="기간"
                isSearching={search.isSearching}
                resultCount={search.filtered.length}
                showReorderHint={false}
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => setModalEra("new")}
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-zinc-900 px-4 text-sm font-bold text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            + 새 기간
          </button>
        </div>

        {isLoading && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            불러오는 중...
          </p>
        )}

        {ready && eras.length === 0 && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            아직 등록된 기간이 없습니다.
          </p>
        )}

        {ready && eras.length > 0 && (
          <>
            {shares.length > 0 && (
              <div className="mb-7">
                <EraShareBar shares={shares} />
              </div>
            )}

            {search.isSearching && search.filtered.length === 0 && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                검색과 일치하는 기간이 없습니다.
              </p>
            )}

            <ul className="flex flex-col gap-3.5" {...drag.containerProps}>
              {search.filtered.map((era, index) => (
                <li
                  key={era.id}
                  id={`era-${era.id}`}
                  {...drag.itemProps(era.id, index)}
                  className={drag.draggingId === era.id ? "opacity-40" : ""}
                >
                  {drag.showLineAt(index) && (
                    <div className="mb-1.5 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                  )}

                  <EraCard
                    summary={summaryOf.get(era.id)!}
                    timelineHref={`/worlds/${worldId}#era-${era.id}`}
                    // 타임라인은 마지막에 보던 보기 방식으로 열린다. 기간
                    // 구획이 있는 것은 기간별 보기뿐이라 먼저 바꿔 둔다.
                    onViewInTimeline={() => setViewMode("era")}
                    onEdit={() => setModalEra(era)}
                    draggable={!search.isSearching}
                    reorderButtons={
                      <ReorderButtons
                        drag={drag}
                        id={era.id}
                        label={era.name}
                      />
                    }
                  />

                  {index === search.filtered.length - 1 &&
                    drag.showLineAt(search.filtered.length) && (
                      <div className="mt-1.5 h-0.5 rounded bg-zinc-900 dark:bg-zinc-50" />
                    )}
                </li>
              ))}
            </ul>
            <ReorderAnnouncer message={drag.announcement} />

            <p className="mx-0.5 mt-3.5 text-xs text-zinc-500 dark:text-zinc-400">
              {search.isSearching
                ? "검색 중에는 순서를 바꿀 수 없습니다. 검색어를 지우면 다시 바꿀 수 있습니다."
                : "끌어서 기간 순서를 바꿉니다."}{" "}
              칩의 숫자는 그 시점 라벨을 쓰는 사건 수입니다.
            </p>
          </>
        )}
      </div>

      {modalEra && (
        <EraFormModal
          worldId={worldId}
          era={modalEra === "new" ? null : modalEra}
          existingCount={eras?.length ?? 0}
          onClose={() => setModalEra(null)}
        />
      )}
    </div>
  );
}

function EraFormModal({
  worldId,
  era,
  existingCount,
  onClose,
}: {
  worldId: number;
  /** 고칠 기간. 새로 만들 때는 null */
  era: Era | null;
  existingCount: number;
  onClose: () => void;
}) {
  const createEra = useCreateEra(worldId);
  const updateEra = useUpdateEra(worldId, era?.id ?? -1);
  const deleteEra = useDeleteEra(worldId);

  return (
    <EntityFormModal
      idPrefix="era"
      labels={FORM_LABELS}
      entity={era}
      existingCount={existingCount}
      isPending={createEra.isPending || updateEra.isPending}
      onCreate={createEra.mutateAsync}
      onUpdate={updateEra.mutateAsync}
      onDelete={deleteEra.mutateAsync}
      onClose={onClose}
    />
  );
}
