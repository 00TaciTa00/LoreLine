"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { FieldLabel } from "./FieldLabel";

export type MultiSelectOption = {
  id: number;
  name: string;
  color: string;
};

type MultiSelectProps = {
  label: string;
  /** 최소 하나는 골라야 하는지 */
  required?: boolean;
  /** 라벨 뒤에 흐리게 덧붙일 말 */
  hint?: string;
  options: MultiSelectOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  /** 아무것도 등록돼 있지 않을 때 보여줄 문구 */
  emptyHint: string;
  placeholder: string;
  /**
   * 칩 모양. 공간은 네모난 테두리 칩, 인물은 색 점이 있는 둥근 칩이다.
   * 목록의 칩(EntityChip)과 같은 규칙이다.
   */
  variant: "place" | "character";
  /** 주면 칩의 이름이 그 항목으로 가는 링크가 된다 */
  hrefOf?: (id: number) => string;
};

/**
 * 고른 것을 칩으로 보여 주고, "+ 추가"를 누르면 검색해서 더 고르는 다중 선택.
 *
 * 후보를 다 펼쳐 두지 않는 이유: 공간·인물이 늘수록 사건 편집 화면이 계속
 * 길어져 아래쪽 버튼이 밀려났다. 화면에는 고른 것만 남기고, 검색칸도 더할
 * 때만 연다.
 */
export function MultiSelect({
  label,
  required,
  hint,
  options,
  selectedIds,
  onChange,
  emptyHint,
  placeholder,
  variant,
  hrefOf,
}: MultiSelectProps) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  /** 검색칸을 닫은 뒤 "+ 추가"로 포커스를 돌려놓을지 */
  const refocusAddButton = useRef(false);

  /** 검색칸이 열려 있는지 */
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  /** 키보드로 훑는 위치 */
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = selectedIds
    .map((id) => options.find((o) => o.id === id))
    .filter((o): o is MultiSelectOption => o !== undefined);

  const matches = options.filter(
    (o) =>
      !selectedIds.includes(o.id) &&
      o.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const hasMoreToAdd = selected.length < options.length;

  // 키보드로 닫았을 때만 포커스를 "+ 추가"로 돌린다. 검색칸이 사라지면
  // 포커스가 문서 맨 위로 떨어져, 다음 Tab이 처음부터 다시 시작한다.
  useEffect(() => {
    if (!adding && refocusAddButton.current) {
      refocusAddButton.current = false;
      addButtonRef.current?.focus();
    }
  }, [adding]);

  function closeSearch(options?: { refocus: boolean }) {
    refocusAddButton.current = options?.refocus ?? false;
    setAdding(false);
    setQuery("");
    setActiveIndex(0);
  }

  function add(id: number) {
    onChange([...selectedIds, id]);
    setQuery("");
    setActiveIndex(0);
    // 연속으로 고를 수 있게 입력창에 포커스를 남긴다.
    inputRef.current?.focus();
  }

  function remove(id: number) {
    onChange(selectedIds.filter((x) => x !== id));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, matches.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Enter") {
      // 폼 제출을 가로채고 후보를 고른다.
      e.preventDefault();
      const pick = matches[activeIndex];
      if (pick) add(pick.id);
      return;
    }
    if (e.key === "Escape") {
      // 검색칸만 닫는다. 바깥의 편집 화면(패널·창)은 document에서 Esc를
      // 듣는데, React도 document에서 이벤트를 받으므로 stopPropagation으로는
      // 막지 못한다. "이미 처리했다"는 표시를 남기고, 바깥은 그것을 본다.
      e.preventDefault();
      closeSearch({ refocus: true });
      return;
    }
    // 빈 입력에서 지우기를 누르면 마지막 선택을 뺀다.
    if (e.key === "Backspace" && query === "" && selected.length > 0) {
      remove(selected[selected.length - 1].id);
    }
  }

  const isPlace = variant === "place";
  const chipShape = isPlace
    ? "rounded-md border border-zinc-200 px-2.5 dark:border-zinc-700"
    : "rounded-full border border-transparent bg-zinc-100 px-3 dark:bg-zinc-800";

  return (
    <div>
      {/*
        입력이 검색칸·칩 여러 개로 나뉘어 있어 htmlFor로 하나를 가리킬 수 없다.
        대신 검색칸에 aria-required를 붙여 필수라는 사실을 전한다.
      */}
      <FieldLabel required={required} hint={hint}>
        {label}
      </FieldLabel>

      {options.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{emptyHint}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {selected.map((option) => (
              <span
                key={option.id}
                className={`inline-flex min-h-8 max-w-full items-center gap-1.5 text-[13px] text-zinc-900 dark:text-zinc-100 ${chipShape}`}
              >
                {!isPlace && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: option.color }}
                  />
                )}
                {hrefOf ? (
                  <Link
                    href={hrefOf(option.id)}
                    className="truncate hover:underline"
                  >
                    {option.name}
                  </Link>
                ) : (
                  <span className="truncate">{option.name}</span>
                )}
                <button
                  type="button"
                  onClick={() => remove(option.id)}
                  aria-label={`${option.name} 제거`}
                  className="-mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                >
                  ✕
                </button>
              </span>
            ))}

            {hasMoreToAdd && !adding && (
              <button
                ref={addButtonRef}
                type="button"
                onClick={() => setAdding(true)}
                // "+ 추가"가 공간에도 인물에도 있으므로 무엇을 더하는지 밝힌다.
                aria-label={`${label} 추가`}
                className={`min-h-8 border border-dashed border-zinc-300 text-[13px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-900 dark:border-zinc-600 dark:text-zinc-400 dark:hover:text-zinc-100 ${
                  isPlace ? "rounded-md px-2.5" : "rounded-full px-3"
                }`}
              >
                + 추가
              </button>
            )}
          </div>

          {adding && (
            <div className="relative mt-2">
              {/* 바깥을 누르면 닫힌다. 검색칸과 후보 목록은 이 위에 올린다. */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => closeSearch()}
                aria-hidden
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                role="combobox"
                aria-required={required}
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                // "+ 추가"를 눌러 연 칸이므로 바로 입력할 수 있게 한다.
                autoFocus
                className="relative z-20 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
              <ul
                id={listId}
                role="listbox"
                className="absolute top-full right-0 left-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
              >
                {matches.length === 0 ? (
                  <li className="px-2 py-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {query.trim()
                      ? "일치하는 항목이 없습니다."
                      : "모두 선택했습니다."}
                  </li>
                ) : (
                  matches.map((option, index) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => add(option.id)}
                        className={`flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm ${
                          index === activeIndex
                            ? "bg-zinc-100 dark:bg-zinc-800"
                            : ""
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: option.color }}
                        />
                        <span className="truncate">{option.name}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
