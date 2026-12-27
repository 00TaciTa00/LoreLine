import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/api/client";
import type { SearchResults } from "@/lib/search";

/**
 * 전체 검색.
 *
 * @param query normalizeSearchQuery를 거친 검색어. null이면 묻지 않는다.
 */
export function useSearch(query: string | null) {
  return useQuery({
    queryKey: ["search", query],
    queryFn: () =>
      fetchJson<{ results: SearchResults }>(
        `/api/search?q=${encodeURIComponent(query ?? "")}`,
      ),
    select: (data) => data.results,
    enabled: query !== null,
    // 글자를 더 치는 동안 앞 결과를 그대로 보여 준다. 없으면 한 글자 칠
    // 때마다 목록이 비었다가 다시 찬다.
    placeholderData: keepPreviousData,
    // 이름을 고치거나 항목을 지운 직후에 찾아도 옛 결과가 나오지 않게 한다.
    // 다른 화면의 변경은 이 조회를 무효화하지 않는다.
    staleTime: 0,
  });
}
