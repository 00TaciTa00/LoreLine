"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { FieldLabel } from "@/components/ui/FieldLabel";
import { Modal } from "@/components/ui/Modal";
import { MultiSelect } from "@/components/ui/MultiSelect";
import {
  RichTextEditor,
  isEmptyRichText,
} from "@/components/ui/RichTextEditor";
import type {
  Character,
  Era,
  EventItem,
  EventPlacement,
  Place,
} from "@/lib/api/types";
import {
  useCreateEvent,
  useDeleteEvent,
  useUpdateEvent,
} from "@/lib/query/events";
import { formatDisplayTime } from "@/lib/timeline/display-time";
import { placementNeighbors } from "@/lib/timeline/neighbors";

type EventFormProps = {
  worldId: number;
  /** 고칠 사건. 새로 만드는 중이면 null. */
  event: EventItem | null;
  places: Place[];
  characters: Character[];
  /** 상위 기간 선택지 */
  eras: Era[];
  /** 작중 시간순으로 정렬된 같은 세계관의 사건들 (순서 지정 선택지로 사용) */
  events: EventItem[];
  /** 저장하거나 지운 뒤에 부른다. 이때는 묻지 않고 닫는다. */
  onClose: () => void;
};

/** 순서를 바꾸지 않음을 나타내는 select 값 (수정 시 기본값) */
const KEEP_ORDER = "keep";

/** 고치던 내용을 두고 떠나려 할 때 묻는 말 */
export const DISCARD_CONFIRM = "저장하지 않은 변경이 있습니다. 버릴까요?";

const INPUT_CLASS =
  "h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50";

/** 고른 순서는 따지지 않고 같은 것들을 골랐는지 본다 */
function sameIds(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

/**
 * 내용이 같은지 볼 때 쓰는 꼴. 편집기는 글자를 다 지워도 빈 문단(<p></p>)을
 * 남기는데, 그것은 처음부터 비어 있던 것과 같다.
 */
function normalizeRichText(html: string | null | undefined): string {
  return !html || isEmptyRichText(html) ? "" : html;
}

/**
 * 타임라인 옆에 붙는 사건 편집 패널.
 *
 * 목록을 가리지 않으려고 창으로 띄우지 않는다. 어느 사건을 고치는지, 앞뒤에
 * 무엇이 있는지 보면서 고칠 수 있다.
 *
 * 화면 너비에 따라 놓이는 방식만 달라지고 DOM은 하나다.
 * - 아주 넓은 화면(xl): 목록 오른쪽에 나란히 놓인다
 * - 중간: 오른쪽에서 목록 위로 덮인다
 * - 좁은 화면: 화면 전체를 덮는다
 */
export function EventEditPanel({
  onRequestClose,
  onDirtyChange,
  ...form
}: EventFormProps & {
  /** 닫기 단추나 Esc. 고치던 내용이 있으면 부르는 쪽이 버릴지 묻는다. */
  onRequestClose: () => void;
  /** 고친 내용이 생기거나 없어질 때 */
  onDirtyChange: (dirty: boolean) => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const eventKey = form.event?.id ?? "new";

  // 열리거나 다른 사건으로 바뀌면 패널로 포커스를 옮긴다. 패널은 DOM에서
  // 목록 뒤에 있어, 옮기지 않으면 키보드로는 목록 끝까지 가야 닿는다.
  // 입력칸이 아니라 패널 자체에 두는 이유: 휴대폰에서 사건을 읽으려고
  // 열었을 뿐인데 자판이 올라오면 안 된다.
  useEffect(() => {
    panelRef.current?.focus();
  }, [eventKey]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // 안쪽(검색칸, 세계관 바꾸기 목록)이 이미 쓴 Esc는 넘긴다.
      if (e.key === "Escape" && !e.defaultPrevented) onRequestClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onRequestClose]);

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label={form.event ? "사건 편집" : "새 사건"}
      className="fixed inset-0 z-50 flex flex-col bg-white outline-none md:left-auto md:w-[400px] md:border-l md:border-zinc-200 md:shadow-xl xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:shadow-none dark:bg-zinc-950 dark:md:border-zinc-800"
    >
      {/* 사건이 바뀌면 폼을 새로 만든다. 입력값이 앞 사건의 것으로 남지 않게. */}
      <EventForm
        key={eventKey}
        {...form}
        layout="panel"
        onRequestClose={onRequestClose}
        onDirtyChange={onDirtyChange}
      />
    </aside>
  );
}

/**
 * 같은 편집 화면을 창으로 띄운 것. 타임라인이 아닌 곳(공간·인물의 관련 사건
 * 목록)에서 사건을 고칠 때 쓴다. 거기에는 옆에 붙일 사건 목록이 없다.
 */
export function EventFormModal(props: EventFormProps) {
  const isDirty = useRef(false);
  const setDirty = useCallback((dirty: boolean) => {
    isDirty.current = dirty;
  }, []);

  return (
    <Modal
      title={props.event ? "사건 수정" : "새 사건"}
      onClose={() => {
        if (!isDirty.current || confirm(DISCARD_CONFIRM)) props.onClose();
      }}
    >
      <EventForm {...props} layout="modal" onDirtyChange={setDirty} />
    </Modal>
  );
}

function EventForm({
  worldId,
  event,
  places,
  characters,
  eras,
  events,
  onClose,
  layout,
  onRequestClose,
  onDirtyChange,
}: EventFormProps & {
  /** 패널은 윗줄과 고정된 아랫줄을 직접 그리고, 창은 Modal의 것을 쓴다 */
  layout: "panel" | "modal";
  onRequestClose?: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const createEvent = useCreateEvent(worldId);
  const updateEvent = useUpdateEvent(worldId, event?.id ?? -1);
  const deleteEvent = useDeleteEvent(worldId);

  const initialEraId = event?.era ? String(event.era.id) : "";
  // 수정 시에는 기본이 "순서 유지", 생성 시에는 "맨 뒤".
  const initialPlacement = event ? KEEP_ORDER : "end";

  const [title, setTitle] = useState(event?.title ?? "");
  const [eraId, setEraId] = useState(initialEraId);
  const [displayTime, setDisplayTime] = useState(event?.displayTime ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [placeIds, setPlaceIds] = useState<number[]>(
    event?.places.map((p) => p.id) ?? [],
  );
  const [characterIds, setCharacterIds] = useState<number[]>(
    event?.characters.map((c) => c.id) ?? [],
  );
  const [placement, setPlacement] = useState<string>(initialPlacement);
  const [error, setError] = useState<string | null>(null);

  const isSaving = createEvent.isPending || updateEvent.isPending;
  const isPending = isSaving || deleteEvent.isPending;
  // 자기 자신 뒤로 보내는 선택지는 의미가 없으므로 제외한다.
  const otherEvents = events.filter((e) => e.id !== event?.id);

  const isDirty =
    title !== (event?.title ?? "") ||
    eraId !== initialEraId ||
    displayTime !== (event?.displayTime ?? "") ||
    normalizeRichText(description) !== normalizeRichText(event?.description) ||
    placement !== initialPlacement ||
    !sameIds(placeIds, event?.places.map((p) => p.id) ?? []) ||
    !sameIds(characterIds, event?.characters.map((c) => c.id) ?? []);

  // 고치던 내용이 있는지를 바깥에 알린다. 바깥(닫기, 다른 사건 고르기)이
  // 버릴지 물을 때 쓴다. 폼이 사라지면 고치던 것도 없다.
  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function toPlacement(): EventPlacement | undefined {
    if (placement === KEEP_ORDER) return undefined;
    if (placement === "first" || placement === "end") return placement;
    return Number(placement);
  }

  // 고른 자리에 놓으면 앞뒤에 무엇이 오는지. 저장하기 전에 미리 보인다.
  const neighbors = placementNeighbors(
    events,
    event?.id ?? null,
    toPlacement(),
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !displayTime.trim()) return;
    if (placeIds.length === 0) {
      setError("공간을 최소 1개 이상 선택하세요.");
      return;
    }
    if (characterIds.length === 0) {
      setError("인물을 최소 1개 이상 선택하세요.");
      return;
    }

    try {
      if (event) {
        await updateEvent.mutateAsync({
          title: title.trim(),
          eraId: eraId ? Number(eraId) : null,
          displayTime: displayTime.trim(),
          description: isEmptyRichText(description) ? null : description,
          placeIds,
          characterIds,
          placement: toPlacement(),
        });
      } else {
        await createEvent.mutateAsync({
          title: title.trim(),
          eraId: eraId ? Number(eraId) : null,
          displayTime: displayTime.trim(),
          description: isEmptyRichText(description) ? undefined : description,
          placeIds,
          characterIds,
          placement: toPlacement(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
    }
  }

  async function handleDelete() {
    if (!event) return;
    if (!confirm(`"${event.title}" 사건을 삭제할까요?`)) return;

    setError(null);
    try {
      await deleteEvent.mutateAsync(event.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제에 실패했습니다.");
    }
  }

  const isPanel = layout === "panel";
  const eraName = eras.find((it) => String(it.id) === eraId)?.name;
  // 패널 윗줄. 지금 입력한 값으로 적어, 고치는 대로 따라 바뀐다.
  const heading = event
    ? [eraName, displayTime.trim()].filter(Boolean).join(" · ") || "사건 편집"
    : "새 사건";

  return (
    <form
      onSubmit={handleSubmit}
      className={isPanel ? "flex min-h-0 flex-1 flex-col" : "flex flex-col"}
    >
      {isPanel && (
        <div className="flex shrink-0 items-center gap-2 px-6 pt-4 pb-2">
          <h2 className="min-w-0 flex-1 truncate text-[13px] text-zinc-600 dark:text-zinc-400">
            {heading}
          </h2>
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="닫기"
            className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
      )}

      <div
        className={`flex flex-col gap-[18px] ${
          isPanel ? "min-h-0 flex-1 overflow-y-auto px-6 pb-6" : ""
        }`}
      >
        <div>
          <FieldLabel htmlFor="event-title" required>
            사건 이름
          </FieldLabel>
          <input
            id="event-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="사건 제목"
            required
            className={`${INPUT_CLASS} text-lg font-bold`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <FieldLabel htmlFor="event-era">상위 기간</FieldLabel>
            <select
              id="event-era"
              value={eraId}
              onChange={(e) => setEraId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">상위 기간 없음</option>
              {eras.map((it) => (
                <option key={it.id} value={String(it.id)}>
                  {it.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="event-display-time" required>
              시점 라벨
            </FieldLabel>
            <input
              id="event-display-time"
              value={displayTime}
              onChange={(e) => setDisplayTime(e.target.value)}
              placeholder="예: 789년"
              required
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="event-placement">작중 순서</FieldLabel>
          {/*
            순서는 숫자로 보여 줄 수 없어(sort_key는 뜻 없는 간격값이다)
            무엇과 무엇 사이인지로 보인다. 아래에서 자리를 고르면 저장하기
            전에 바로 바뀐다.
          */}
          <div className="overflow-hidden rounded-lg border border-zinc-200 text-[13px] dark:border-zinc-800">
            <p className="truncate px-3 py-[9px] text-zinc-500 dark:text-zinc-400">
              {neighbors.prev ? (
                <>
                  <span aria-hidden="true">↑ </span>
                  <span className="sr-only">앞 사건: </span>
                  {neighbors.prev.title}
                </>
              ) : (
                "맨 앞입니다"
              )}
            </p>
            <p className="truncate bg-zinc-900 px-3 py-[9px] font-bold text-white dark:bg-zinc-50 dark:text-zinc-900">
              {title.trim() || "(이름 없음)"}
            </p>
            <p className="truncate px-3 py-[9px] text-zinc-500 dark:text-zinc-400">
              {neighbors.next ? (
                <>
                  <span aria-hidden="true">↓ </span>
                  <span className="sr-only">뒤 사건: </span>
                  {neighbors.next.title}
                </>
              ) : (
                "맨 뒤입니다"
              )}
            </p>
          </div>
          <select
            id="event-placement"
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
            className={`${INPUT_CLASS} mt-2`}
          >
            {event && <option value={KEEP_ORDER}>순서 유지</option>}
            <option value="first">맨 앞으로</option>
            <option value="end">맨 뒤로</option>
            {otherEvents.map((e) => (
              <option key={e.id} value={String(e.id)}>
                {formatDisplayTime(e)} · {e.title} 다음으로
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {/*
              끌 목록이 보이는 것은 패널에서 고칠 때뿐이고, 그것도 넓은
              화면에서만이다. 좁은 화면에서는 패널이 목록을 다 덮는다.
            */}
            {isPanel && event ? (
              <>
                <span className="hidden md:inline">
                  목록에서 끌어서 옮기면 바로 반영됩니다. 멀리 옮길 때는 여기서
                  자리를 골라 저장하세요.
                </span>
                <span className="md:hidden">
                  자리를 골라 저장하면 순서가 바뀝니다.
                </span>
              </>
            ) : (
              "시점 라벨과 별개로, 연표에 놓이는 순서를 정합니다."
            )}
          </p>
        </div>

        <div>
          <FieldLabel>내용</FieldLabel>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder="이 사건에서 무슨 일이 있었는지 적어보세요"
          />
        </div>

        <MultiSelect
          label="공간"
          required
          variant="place"
          options={places}
          selectedIds={placeIds}
          onChange={setPlaceIds}
          hrefOf={(id) => `/worlds/${worldId}/places#place-${id}`}
          emptyHint="등록된 공간이 없습니다. 먼저 공간을 만드세요."
          placeholder="공간 검색"
        />

        <MultiSelect
          label="인물"
          required
          variant="character"
          options={characters}
          selectedIds={characterIds}
          onChange={setCharacterIds}
          hrefOf={(id) => `/worlds/${worldId}/characters#character-${id}`}
          emptyHint="등록된 인물이 없습니다. 먼저 인물을 만드세요."
          placeholder="인물 검색"
        />

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>

      <div
        className={`flex items-center gap-2.5 border-t border-zinc-100 dark:border-zinc-800 ${
          isPanel ? "shrink-0 px-6 py-3" : "mt-5 pt-3"
        }`}
      >
        {event && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="h-11 rounded-lg px-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950"
          >
            삭제
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="ml-auto h-11 rounded-lg bg-zinc-900 px-[22px] text-sm font-bold text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isSaving ? "저장 중..." : "저장"}
        </button>
      </div>
    </form>
  );
}
