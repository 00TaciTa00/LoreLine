"use client";

import { useParams } from "next/navigation";

import {
  EntityFormModal,
  type EntityFormLabels,
} from "@/components/entity-list/EntityFormModal";
import {
  EntityListPage,
  type EntityEventsProps,
  type EntityFormProps,
  type EntityIdPrefix,
  type EntityListLabels,
} from "@/components/entity-list/EntityListPage";
import { RelatedEventList } from "@/components/entity-list/RelatedEventList";
import type { Era } from "@/lib/api/types";
import {
  useCreateEra,
  useDeleteEra,
  useEra,
  useEras,
  useReorderEra,
  useUpdateEra,
} from "@/lib/query/eras";

const ID_PREFIX: EntityIdPrefix = "era";

// 화면 제목은 "시간"이지만 항목 하나하나는 "기간"이라고 부른다.
// 삭제 확인 문구만 예전부터 "시간"이다. 바꾸면 화면 문구가 바뀌므로 따로 다룬다.
const LIST_LABELS: EntityListLabels = {
  title: "시간",
  createButton: "+ 새 기간",
  searchPlaceholder: "기간 이름 검색",
  itemLabel: "기간",
  empty: "아직 등록된 기간이 없습니다.",
  noMatch: "검색과 일치하는 기간이 없습니다.",
  eventsButton: "이 기간의 사건",
};

const FORM_LABELS: EntityFormLabels = {
  createTitle: "새 기간",
  editTitle: "기간 수정",
  nameLabel: "기간 이름",
  descriptionPlaceholder: "이 기간이 어떤 시대인지 적어보세요 (선택)",
  deleteConfirm: (name) => `"${name}" 시간을 삭제할까요?`,
};

export default function ErasPage() {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  const { data: eras, isLoading } = useEras(worldId);
  const reorderEra = useReorderEra(worldId);

  return (
    <EntityListPage
      worldId={worldId}
      idPrefix={ID_PREFIX}
      labels={LIST_LABELS}
      items={eras}
      isLoading={isLoading}
      reorder={{
        move: (eraId, placement) => reorderEra.mutate({ eraId, placement }),
        isPending: reorderEra.isPending,
        isError: reorderEra.isError,
      }}
      Events={EraEvents}
      FormModal={EraFormModal}
    />
  );
}

function EraEvents({
  worldId,
  entityId,
  onSelectEvent,
  allEvents,
}: EntityEventsProps) {
  const { data, isLoading } = useEra(worldId, entityId);

  return (
    <RelatedEventList
      events={data?.events}
      isLoading={isLoading}
      emptyText="이 기간에 속한 사건이 없습니다."
      onSelectEvent={onSelectEvent}
      allEvents={allEvents}
    />
  );
}

function EraFormModal({
  worldId,
  entity,
  existingCount,
  onClose,
}: EntityFormProps<Era>) {
  const createEra = useCreateEra(worldId);
  const updateEra = useUpdateEra(worldId, entity?.id ?? -1);
  const deleteEra = useDeleteEra(worldId);

  return (
    <EntityFormModal
      idPrefix={ID_PREFIX}
      labels={FORM_LABELS}
      entity={entity}
      existingCount={existingCount}
      isPending={createEra.isPending || updateEra.isPending}
      onCreate={createEra.mutateAsync}
      onUpdate={updateEra.mutateAsync}
      onDelete={deleteEra.mutateAsync}
      onClose={onClose}
    />
  );
}
