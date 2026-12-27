"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { useSearch } from "@/lib/query/search";
import {
  flattenSearchResults,
  normalizeSearchQuery,
  SEARCH_GROUPS,
  searchHitHref,
  type SearchHit,
  type SearchResults,
} from "@/lib/search";

/** 마지막 글자를 친 뒤 이만큼 기다렸다가 서버에 묻는다 */
const DEBOUNCE_MS = 200;

const PLACEHOLDER = "세계관, 사건, 인물 검색";

type SearchStatus = "idle" | "loading" | "error" | "empty" | "results";

type SearchState = {
  text: string;
  setText: (value: string) => void;
  status: SearchStatus;
  results: SearchResults | undefined;
  /** 앞 검색어의 결과를 잠깐 보여 주는 중인지 */
  isStale: boolean;
  hitCount: number;
  /** 화살표 키로 가리키는 결과. 처음에는 맨 위 결과다. */
  active: SearchHit | null;
  /** 화살표와 Enter를 처리한다. Enter로 골랐으면 onPick을 부른다. */
  handleKeyDown: (
    e: React.KeyboardEvent<HTMLInputElement>,
    onPick: () => void,
  ) => void;
  reset: () => void;
};

/** 결과 한 줄의 DOM id. 입력 칸이 aria-activedescendant로 가리킨다. */
const optionId = (listId: string, hit: SearchHit) =>
  `${listId}-${hit.kind}-${hit.id}`;

/**
 * 검색 칸의 상태. 드롭다운(홈)과 전체 화면(좁은 화면)이 같이 쓴다.
 */
function useGlobalSearch(): SearchState {
  const router = useRouter();
  const [text, setText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const typed = normalizeSearchQuery(text);
  const query = normalizeSearchQuery(useDebouncedValue(text, DEBOUNCE_MS));
  const { data, isError, isPlaceholderData } = useSearch(query);

  // 입력을 지우면 늦춘 값을 기다리지 않고 바로 비운다.
  const results = typed !== null && query !== null ? data : undefined;
  const hits = results ? flattenSearchResults(results) : [];
  const active = hits[Math.min(activeIndex, hits.length - 1)] ?? null;

  const status: SearchStatus =
    typed === null
      ? "idle"
      : isError
        ? "error"
        : results === undefined
          ? "loading"
          : hits.length === 0
            ? "empty"
            : "results";

  function move(step: 1 | -1) {
    if (hits.length === 0) return;
    const current = Math.min(activeIndex, hits.length - 1);
    setActiveIndex((current + step + hits.length) % hits.length);
  }

  return {
    text,
    setText: (value) => {
      setText(value);
      setActiveIndex(0);
    },
    status,
    results,
    isStale: isPlaceholderData,
    hitCount: hits.length,
    active,
    handleKeyDown: (e, onPick) => {
      // 한글을 조합하는 중의 Enter와 화살표는 글자를 확정하는 키다.
      if (e.nativeEvent.isComposing) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "Enter" && active) {
        e.preventDefault();
        router.push(searchHitHref(active));
        onPick();
      }
    },
    reset: () => {
      setText("");
      setActiveIndex(0);
    },
  };
}

/**
 * 세계관 목록(홈) 머리줄의 검색 칸. 결과가 칸 아래로 펼쳐진다.
 *
 * 세계관·사건·인물·공간·기간의 이름을 한 번에 찾고, 고르면 그 항목으로 간다.
 */
export function GlobalSearch({ className = "" }: { className?: string }) {
  const search = useGlobalSearch();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const showPanel = isOpen && search.status !== "idle";

  function pick() {
    search.reset();
    setIsOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div
      className={`relative ${className}`}
      // 칸과 결과 밖으로 포커스가 나가면 닫는다. 결과를 누를 때는 포커스가
      // 그 줄로 옮겨 가므로(안쪽이라) 닫히지 않는다.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
      }}
    >
      <SearchField
        inputRef={inputRef}
        search={search}
        listId={listId}
        expanded={showPanel}
        onFocus={() => setIsOpen(true)}
        onChange={(value) => {
          search.setText(value);
          setIsOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && showPanel && !e.nativeEvent.isComposing) {
            // 결과만 접는다. 검색어는 남긴다.
            e.preventDefault();
            setIsOpen(false);
            return;
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") setIsOpen(true);
          search.handleKeyDown(e, pick);
        }}
      />

      {showPanel && (
        <div className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-[min(70vh,480px)] overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <SearchBody search={search} listId={listId} onPick={pick} />
        </div>
      )}

      <SearchAnnouncement search={search} />
    </div>
  );
}

/**
 * 좁은 화면 윗줄의 검색 단추. 누르면 검색이 화면 전체로 열린다.
 *
 * 윗줄에는 검색 칸을 둘 자리가 없고, 결과도 화면 폭을 다 써야 읽힌다.
 */
export function SearchButton() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="검색"
        aria-haspopup="dialog"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-900 hover:bg-zinc-100 dark:text-zinc-50 dark:hover:bg-zinc-800"
      >
        <SearchIcon size={20} />
      </button>

      {isOpen && (
        <SearchSheet
          onClose={() => {
            setIsOpen(false);
            buttonRef.current?.focus();
          }}
          // 결과를 골라 다른 화면으로 가는 길이면 단추로 포커스를 돌릴 일이 없다.
          onPick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function SearchSheet({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick: () => void;
}) {
  const search = useGlobalSearch();
  const listId = useId();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="전체 검색"
      className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-zinc-950"
      // 안의 어디에 포커스가 있든 Esc로 닫는다. 쓴 키라고 표시해 두어, 뒤에
      // 깔린 화면(사건 편집 패널 등)이 같은 Esc에 닫히지 않게 한다.
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="flex items-center gap-2 border-b border-zinc-200 py-2.5 pr-2 pl-4 dark:border-zinc-800">
        <SearchField
          className="flex-1"
          search={search}
          listId={listId}
          expanded={search.status === "results"}
          autoFocus
          // 16px보다 작으면 iOS가 칸을 누를 때 화면을 확대한다.
          inputClassName="text-base"
          onChange={search.setText}
          onKeyDown={(e) => search.handleKeyDown(e, onPick)}
        />
        <button
          type="button"
          onClick={onClose}
          className="h-11 shrink-0 rounded-lg px-3 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          닫기
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
        {search.status === "idle" ? (
          <p className="px-4 py-5 text-sm text-zinc-500 dark:text-zinc-400">
            세계관, 사건, 인물, 공간, 기간을 이름으로 찾습니다.
          </p>
        ) : (
          <SearchBody search={search} listId={listId} onPick={onPick} />
        )}
      </div>

      <SearchAnnouncement search={search} />
    </div>
  );
}

function SearchField({
  search,
  listId,
  expanded,
  onChange,
  onKeyDown,
  onFocus,
  inputRef,
  autoFocus = false,
  className = "",
  inputClassName = "text-sm",
}: {
  search: SearchState;
  listId: string;
  /** 결과 목록이 펼쳐져 있는지 */
  expanded: boolean;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onFocus?: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  autoFocus?: boolean;
  className?: string;
  inputClassName?: string;
}) {
  const activeId =
    expanded && search.active ? optionId(listId, search.active) : undefined;

  // 화살표로 옮긴 줄이 목록 밖으로 나가 있으면 보이는 곳으로 데려온다.
  useEffect(() => {
    if (activeId) {
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeId]);

  return (
    <label
      className={`flex h-11 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 focus-within:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus-within:border-zinc-300 ${className}`}
    >
      <SearchIcon size={16} className="shrink-0 text-zinc-500" />
      <input
        ref={inputRef}
        type="search"
        value={search.text}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        placeholder={PLACEHOLDER}
        aria-label="전체 검색"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-autocomplete="list"
        autoComplete="off"
        autoFocus={autoFocus}
        className={`min-w-0 flex-1 bg-transparent text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 ${inputClassName}`}
      />
    </label>
  );
}

/** 결과 목록, 또는 결과 대신 보일 안내 한 줄 */
function SearchBody({
  search,
  listId,
  onPick,
}: {
  search: SearchState;
  listId: string;
  onPick: () => void;
}) {
  if (search.status !== "results" || !search.results) {
    return (
      <p className="px-4 py-5 text-sm text-zinc-500 dark:text-zinc-400">
        {search.status === "error"
          ? "검색하지 못했습니다. 잠시 뒤 다시 해보세요."
          : search.status === "empty"
            ? "일치하는 항목이 없습니다."
            : "찾는 중..."}
      </p>
    );
  }

  const results = search.results;

  return (
    <div
      id={listId}
      role="listbox"
      aria-label="검색 결과"
      aria-busy={search.isStale}
      // 앞 검색어의 결과가 남아 있는 동안에는 흐리게 둔다.
      className={`py-1.5 ${search.isStale ? "opacity-60" : ""}`}
    >
      {SEARCH_GROUPS.map((group) => {
        const hits = results[group.key];
        if (hits.length === 0) return null;
        const headingId = `${listId}-${group.key}`;

        return (
          <div key={group.key} role="group" aria-labelledby={headingId}>
            <p
              id={headingId}
              className="px-4 pt-2.5 pb-1 text-xs font-bold text-zinc-500 dark:text-zinc-400"
            >
              {group.label}
            </p>
            {hits.map((hit) => {
              const isActive =
                search.active?.kind === hit.kind && search.active.id === hit.id;

              return (
                <Link
                  key={hit.id}
                  id={optionId(listId, hit)}
                  role="option"
                  aria-selected={isActive}
                  // 목록 안은 화살표로 다닌다. Tab으로는 지나가지 않는다.
                  tabIndex={-1}
                  href={searchHitHref(hit)}
                  onClick={onPick}
                  className={`flex min-h-11 items-center gap-2.5 px-4 py-1.5 text-sm ${
                    isActive
                      ? "bg-zinc-100 dark:bg-zinc-800"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  {hit.color && (
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: hit.color }}
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-bold text-zinc-900 dark:text-zinc-50">
                      {hit.name}
                    </span>
                    {hit.detail && (
                      // 앞의 빈칸은 화면 낭독기가 이름과 붙여 읽지 않게 하는
                      // 진짜 글자다. 여백(margin)만 두면 한 낱말로 읽는다.
                      <span className="ml-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {" "}
                        {hit.detail}
                      </span>
                    )}
                  </span>
                  {/* 세계관 결과는 이름이 곧 세계관이라 또 적지 않는다. */}
                  {hit.kind !== "world" && (
                    <span className="max-w-[40%] shrink-0 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {hit.worldName}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** 결과가 몇 개인지를 화면 낭독기에 알린다. 눈에는 목록이 보이므로 숨긴다. */
function SearchAnnouncement({ search }: { search: SearchState }) {
  return (
    <p role="status" className="sr-only">
      {search.status === "results"
        ? `결과 ${search.hitCount}개`
        : search.status === "empty"
          ? "일치하는 항목이 없습니다."
          : ""}
    </p>
  );
}

function SearchIcon({
  size,
  className = "",
}: {
  size: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}
