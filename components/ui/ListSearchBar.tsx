"use client";

type ListSearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  /** 걸러진 결과 수 (검색 중일 때만 쓴다) */
  resultCount: number;
  isSearching: boolean;
  /** 무엇을 찾는 칸인지. 낭독용 이름에 쓴다. 예: "인물" */
  itemLabel: string;
  /**
   * 검색 중에는 순서를 못 바꾼다는 안내를 칸 아래에 적을지. 칸이 머리줄 안에
   * 좁게 들어갈 때는 끄고, 부르는 쪽이 넓은 자리에 따로 적는다.
   */
  showReorderHint?: boolean;
};

export function ListSearchBar({
  value,
  onChange,
  resultCount,
  isSearching,
  itemLabel,
  showReorderHint = true,
}: ListSearchBarProps) {
  return (
    <div>
      <div className="relative">
        {/*
          무엇을 찾는 칸인지는 페이지 제목이 이미 말해 주므로 보이는 글자는
          "검색"으로 충분하다. 낭독기는 제목과 떨어져 이 칸만 읽을 수 있어
          이름에는 대상을 남긴다.
        */}
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="검색"
          aria-label={`${itemLabel} 검색`}
          className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 pr-14 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
        />
        {isSearching && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
            {resultCount}건
          </span>
        )}
      </div>

      {/* 결과가 없으면 바꿀 순서 자체가 없으므로 안내하지 않는다 */}
      {showReorderHint && isSearching && resultCount > 0 && (
        <p className="mt-1 text-xs text-zinc-500">
          검색 중에는 순서를 바꿀 수 없습니다. 검색어를 지우면 다시 바꿀 수
          있습니다.
        </p>
      )}
    </div>
  );
}
