"use client";

import Link from "next/link";
import { useState } from "react";

import { GlobalSearch } from "@/components/search/GlobalSearch";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Modal } from "@/components/ui/Modal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { UpdatesLink } from "@/components/updates/UpdatesLink";
import {
  RichTextEditor,
  isEmptyRichText,
  richTextToPlainText,
} from "@/components/ui/RichTextEditor";
import type { World, WorldListItem } from "@/lib/api/types";
import {
  useCreateWorld,
  useDeleteWorld,
  useUpdateWorld,
  useWorlds,
} from "@/lib/query/worlds";
import { isWorldEmpty, summarizeWorlds } from "@/lib/world-list";

export default function Home() {
  const { data: worlds, isLoading, isError } = useWorlds();

  // "new"면 생성 팝업, World면 그 세계관의 수정 팝업
  const [modalWorld, setModalWorld] = useState<World | "new" | null>(null);

  const summary = summarizeWorlds(worlds ?? []);

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      {/* 결과 목록이 아래 본문 위로 펼쳐지므로 머리줄을 한 층 올려 둔다. */}
      <header className="relative z-30 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-zinc-200 bg-white px-4 py-4 sm:px-10 dark:border-zinc-800 dark:bg-zinc-900/40">
        <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
          Loreline
        </p>
        {/* 좁은 화면에서는 검색 칸이 둘째 줄을 통째로 쓴다. */}
        <GlobalSearch className="order-last w-full sm:order-none sm:ml-6 sm:w-auto sm:max-w-[420px] sm:flex-[1_1_240px]" />
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <UpdatesLink />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1160px] px-4 pt-8 pb-16 sm:px-10 sm:pt-11">
        <div className="mb-7 flex flex-wrap items-end gap-4">
          <div>
            <h1 className="text-[28px] leading-tight font-bold text-zinc-900 dark:text-zinc-50">
              세계관
            </h1>
            {worlds && (
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                작품 {summary.worlds}개 · 사건 {summary.events}개
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setModalWorld("new")}
            className="ml-auto h-11 rounded-lg bg-zinc-900 px-[18px] text-sm font-bold text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            + 새 세계관
          </button>
        </div>

        {isLoading && <p className="text-sm text-zinc-500">불러오는 중...</p>}
        {isError && (
          <p className="text-sm text-red-600">목록을 불러오지 못했습니다.</p>
        )}

        {worlds && (
          // 칸 최소 너비를 min(320px, 100%)로 잡는다. 320px로만 두면 그보다
          // 좁은 화면에서 칸이 화면 밖으로 넘친다.
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5">
            {worlds.map((w) => (
              <li key={w.id} className="flex">
                <WorldCard world={w} onEdit={() => setModalWorld(w)} />
              </li>
            ))}
            <li className="flex">
              <button
                type="button"
                onClick={() => setModalWorld("new")}
                className="min-h-[196px] w-full rounded-[14px] border-[1.5px] border-dashed border-zinc-300 text-[15px] font-medium text-zinc-600 hover:border-zinc-500 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-100"
              >
                + 새 세계관 만들기
              </button>
            </li>
          </ul>
        )}
      </main>

      {modalWorld && (
        <WorldFormModal
          world={modalWorld === "new" ? null : modalWorld}
          onClose={() => setModalWorld(null)}
        />
      )}
    </div>
  );
}

const STATS: { key: keyof WorldListItem["counts"]; label: string }[] = [
  { key: "events", label: "사건" },
  { key: "characters", label: "인물" },
  { key: "places", label: "공간" },
  { key: "eras", label: "기간" },
];

/**
 * 세계관 한 칸. 이름의 링크를 카드 전체로 늘려(after:inset-0) 어디를 눌러도
 * 들어가게 한다. 수정 단추와 "첫 사건 추가"는 그 위에 올려(z-10) 따로 눌린다.
 * 카드를 통째로 링크로 감싸면 그 안에 단추를 둘 수 없다.
 */
function WorldCard({
  world,
  onEdit,
}: {
  world: WorldListItem;
  onEdit: () => void;
}) {
  const description = world.description
    ? richTextToPlainText(world.description)
    : "";

  return (
    <article className="relative flex min-h-[196px] w-full flex-col gap-3.5 rounded-[14px] border border-zinc-200 bg-white p-[22px] hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600">
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 text-lg font-bold break-words">
          <Link
            href={`/worlds/${world.id}`}
            className="text-zinc-900 after:absolute after:inset-0 after:rounded-[14px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-zinc-900 dark:text-zinc-50 dark:focus-visible:after:outline-zinc-50"
          >
            {world.name}
          </Link>
        </h2>
        <button
          type="button"
          onClick={onEdit}
          // 카드마다 같은 단추가 있으므로 어느 세계관의 것인지 이름에 넣는다.
          aria-label={`${world.name} 수정`}
          title="세계관 수정"
          className="relative z-10 -mt-2.5 -mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
      </div>

      <p className="line-clamp-3 flex-1 text-sm leading-[1.55] text-zinc-600 dark:text-zinc-400">
        {description}
      </p>

      {isWorldEmpty(world.counts) ? (
        <div className="flex items-center gap-3 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
          <span className="flex-1 text-[13px] text-zinc-500 dark:text-zinc-400">
            아직 비어 있어요
          </span>
          <Link
            href={`/worlds/${world.id}?new=event`}
            className="relative z-10 flex h-10 items-center rounded-lg border border-zinc-300 px-3.5 text-[13px] font-bold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
          >
            첫 사건 추가
          </Link>
        </div>
      ) : (
        <dl className="grid grid-cols-4 gap-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
          {STATS.map(({ key, label }) => (
            // 숫자를 위에, 이름을 아래에 보이되 읽는 순서는 이름 → 숫자로 둔다.
            <div key={key} className="flex flex-col-reverse">
              <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                {label}
              </dt>
              <dd className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {world.counts[key]}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function WorldFormModal({
  world,
  onClose,
}: {
  world: World | null;
  onClose: () => void;
}) {
  const createWorld = useCreateWorld();
  const updateWorld = useUpdateWorld(world?.id ?? -1);
  const deleteWorld = useDeleteWorld();

  const [name, setName] = useState(world?.name ?? "");
  const [description, setDescription] = useState(world?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  const isPending = createWorld.isPending || updateWorld.isPending;

  async function handleDelete() {
    if (!world) return;
    if (
      !confirm(
        `"${world.name}" 세계관을 삭제할까요?\n안에 있는 공간·인물·사건도 함께 사라집니다.`,
      )
    ) {
      return;
    }

    setError(null);
    try {
      await deleteWorld.mutateAsync(world.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제에 실패했습니다.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return;

    try {
      if (world) {
        await updateWorld.mutateAsync({
          name: name.trim(),
          description: isEmptyRichText(description) ? "" : description,
        });
      } else {
        await createWorld.mutateAsync({
          name: name.trim(),
          description: isEmptyRichText(description) ? undefined : description,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
    }
  }

  return (
    <Modal title={world ? "세계관 수정" : "새 세계관"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <FieldLabel htmlFor="world-name" required>
            세계관 이름
          </FieldLabel>
          <input
            id="world-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="세계관 이름 (예: 아르텔 대륙기)"
            required
            className="w-full rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>

        <div>
          <FieldLabel>설명</FieldLabel>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder="이 세계관이 어떤 이야기인지 적어보세요 (선택)"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="mt-2 flex items-center justify-between">
          {world ? (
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
