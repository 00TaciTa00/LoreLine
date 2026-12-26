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
import type { Place } from "@/lib/api/types";
import {
  useCreatePlace,
  useDeletePlace,
  usePlace,
  usePlaces,
  useReorderPlace,
  useUpdatePlace,
} from "@/lib/query/places";

const ID_PREFIX: EntityIdPrefix = "place";

const LIST_LABELS: EntityListLabels = {
  title: "공간",
  createButton: "+ 새 공간",
  searchPlaceholder: "공간 이름 검색",
  itemLabel: "공간",
  empty: "아직 등록된 공간이 없습니다.",
  noMatch: "검색과 일치하는 공간이 없습니다.",
  eventsButton: "관련 사건",
};

const FORM_LABELS: EntityFormLabels = {
  createTitle: "새 공간",
  editTitle: "공간 수정",
  nameLabel: "공간 이름",
  descriptionPlaceholder: "이 공간이 어떤 곳인지 적어보세요 (선택)",
  deleteConfirm: (name) => `"${name}" 공간을 삭제할까요?`,
};

export default function PlacesPage() {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  const { data: places, isLoading } = usePlaces(worldId);
  const reorderPlace = useReorderPlace(worldId);

  return (
    <EntityListPage
      worldId={worldId}
      idPrefix={ID_PREFIX}
      labels={LIST_LABELS}
      items={places}
      isLoading={isLoading}
      reorder={{
        move: (placeId, placement) =>
          reorderPlace.mutate({ placeId, placement }),
        isPending: reorderPlace.isPending,
        isError: reorderPlace.isError,
      }}
      Events={PlaceEvents}
      FormModal={PlaceFormModal}
    />
  );
}

function PlaceEvents({
  worldId,
  entityId,
  onSelectEvent,
  allEvents,
}: EntityEventsProps) {
  const { data, isLoading } = usePlace(worldId, entityId);

  return (
    <RelatedEventList
      events={data?.events}
      isLoading={isLoading}
      emptyText="이 공간과 연결된 사건이 없습니다."
      onSelectEvent={onSelectEvent}
      allEvents={allEvents}
    />
  );
}

function PlaceFormModal({
  worldId,
  entity,
  existingCount,
  onClose,
}: EntityFormProps<Place>) {
  const createPlace = useCreatePlace(worldId);
  const updatePlace = useUpdatePlace(worldId, entity?.id ?? -1);
  const deletePlace = useDeletePlace(worldId);

  return (
    <EntityFormModal
      idPrefix={ID_PREFIX}
      labels={FORM_LABELS}
      entity={entity}
      existingCount={existingCount}
      isPending={createPlace.isPending || updatePlace.isPending}
      onCreate={createPlace.mutateAsync}
      onUpdate={updatePlace.mutateAsync}
      onDelete={deletePlace.mutateAsync}
      onClose={onClose}
    />
  );
}
