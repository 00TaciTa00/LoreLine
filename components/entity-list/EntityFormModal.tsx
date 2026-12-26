"use client";

import { useState } from "react";

import { ColorPicker } from "@/components/ui/ColorPicker";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Modal } from "@/components/ui/Modal";
import {
  RichTextEditor,
  isEmptyRichText,
} from "@/components/ui/RichTextEditor";
import { pickColor } from "@/lib/colors";

import type { EntityIdPrefix, ListEntity } from "./EntityListPage";

/**
 * 폼에 나오는 문구. 조사가 낱말마다 달라질 수 있어 조합하지 않고 통째로 받는다.
 */
export type EntityFormLabels = {
  /** 예: "새 인물" */
  createTitle: string;
  /** 예: "인물 수정" */
  editTitle: string;
  /** 이름 칸의 라벨이자 placeholder. 예: "인물 이름" */
  nameLabel: string;
  descriptionPlaceholder: string;
  deleteConfirm: (name: string) => string;
};

type EntityInput = { name: string; description?: string; color?: string };

/**
 * 인물·공간·기간을 만들고 고치는 폼. 셋 다 이름·설명·색만 가진다.
 * 어떤 API를 부를지는 모르고, 저장·삭제는 받은 함수에 맡긴다.
 */
export function EntityFormModal({
  idPrefix,
  labels,
  entity,
  existingCount,
  isPending,
  onCreate,
  onUpdate,
  onDelete,
  onClose,
}: {
  /** 이름 칸 id의 접두어. 예: "character" → "character-name" */
  idPrefix: EntityIdPrefix;
  labels: EntityFormLabels;
  /** 고칠 대상. 새로 만들 때는 null */
  entity: ListEntity | null;
  /** 새 항목의 기본 색을 고르는 데 쓴다 */
  existingCount: number;
  isPending: boolean;
  onCreate: (input: EntityInput) => Promise<unknown>;
  onUpdate: (input: EntityInput) => Promise<unknown>;
  onDelete: (id: number) => Promise<unknown>;
  onClose: () => void;
}) {
  const [name, setName] = useState(entity?.name ?? "");
  const [description, setDescription] = useState(entity?.description ?? "");
  const [color, setColor] = useState(entity?.color ?? pickColor(existingCount));
  const [error, setError] = useState<string | null>(null);

  const nameInputId = `${idPrefix}-name`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return;

    try {
      if (entity) {
        await onUpdate({
          name: name.trim(),
          description: isEmptyRichText(description) ? "" : description,
          color,
        });
      } else {
        await onCreate({
          name: name.trim(),
          description: isEmptyRichText(description) ? undefined : description,
          color,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
    }
  }

  async function handleDelete() {
    if (!entity) return;
    if (!confirm(labels.deleteConfirm(entity.name))) return;

    setError(null);
    try {
      await onDelete(entity.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제에 실패했습니다.");
    }
  }

  return (
    <Modal
      title={entity ? labels.editTitle : labels.createTitle}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <FieldLabel htmlFor={nameInputId} required>
            {labels.nameLabel}
          </FieldLabel>
          <input
            id={nameInputId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={labels.nameLabel}
            required
            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>
        <div>
          <FieldLabel>설명</FieldLabel>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder={labels.descriptionPlaceholder}
          />
        </div>
        <div>
          <FieldLabel>색상</FieldLabel>
          <ColorPicker value={color} onChange={setColor} />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="mt-2 flex items-center justify-between">
          {entity ? (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
            >
              삭제
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {isPending ? "저장 중..." : "저장"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
