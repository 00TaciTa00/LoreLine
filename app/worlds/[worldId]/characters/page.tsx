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
import type { Character } from "@/lib/api/types";
import {
  useCharacter,
  useCharacters,
  useCreateCharacter,
  useDeleteCharacter,
  useReorderCharacter,
  useUpdateCharacter,
} from "@/lib/query/characters";

const ID_PREFIX: EntityIdPrefix = "character";

const LIST_LABELS: EntityListLabels = {
  title: "인물",
  createButton: "+ 새 인물",
  searchPlaceholder: "인물 이름 검색",
  itemLabel: "인물",
  empty: "아직 등록된 인물이 없습니다.",
  noMatch: "검색과 일치하는 인물이 없습니다.",
  eventsButton: "등장 사건",
};

const FORM_LABELS: EntityFormLabels = {
  createTitle: "새 인물",
  editTitle: "인물 수정",
  nameLabel: "인물 이름",
  descriptionPlaceholder: "이 인물이 어떤 사람인지 적어보세요 (선택)",
  deleteConfirm: (name) => `"${name}" 인물을 삭제할까요?`,
};

export default function CharactersPage() {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  const { data: characters, isLoading } = useCharacters(worldId);
  const reorderCharacter = useReorderCharacter(worldId);

  return (
    <EntityListPage
      worldId={worldId}
      idPrefix={ID_PREFIX}
      labels={LIST_LABELS}
      items={characters}
      isLoading={isLoading}
      reorder={{
        move: (characterId, placement) =>
          reorderCharacter.mutate({ characterId, placement }),
        isPending: reorderCharacter.isPending,
        isError: reorderCharacter.isError,
      }}
      Events={CharacterEvents}
      FormModal={CharacterFormModal}
    />
  );
}

function CharacterEvents({
  worldId,
  entityId,
  onSelectEvent,
  allEvents,
}: EntityEventsProps) {
  const { data, isLoading } = useCharacter(worldId, entityId);

  return (
    <RelatedEventList
      events={data?.events}
      isLoading={isLoading}
      emptyText="이 인물이 등장하는 사건이 없습니다."
      onSelectEvent={onSelectEvent}
      allEvents={allEvents}
    />
  );
}

function CharacterFormModal({
  worldId,
  entity,
  existingCount,
  onClose,
}: EntityFormProps<Character>) {
  const createCharacter = useCreateCharacter(worldId);
  const updateCharacter = useUpdateCharacter(worldId, entity?.id ?? -1);
  const deleteCharacter = useDeleteCharacter(worldId);

  return (
    <EntityFormModal
      idPrefix={ID_PREFIX}
      labels={FORM_LABELS}
      entity={entity}
      existingCount={existingCount}
      isPending={createCharacter.isPending || updateCharacter.isPending}
      onCreate={createCharacter.mutateAsync}
      onUpdate={updateCharacter.mutateAsync}
      onDelete={deleteCharacter.mutateAsync}
      onClose={onClose}
    />
  );
}
