import { NextRequest, NextResponse } from "next/server";

import { withDb } from "@/lib/db";
import { searchAll } from "@/lib/db/search";
import { emptySearchResults, normalizeSearchQuery } from "@/lib/search";

// GET /api/search?q=왕궁 - 세계관·사건·인물·공간·기간의 이름을 한 번에 찾는다.
//
// 검색어가 없으면 오류가 아니라 빈 결과로 답한다. 입력 칸을 비운 상태일
// 뿐이고, 그때 DB까지 갈 일도 없다.
export async function GET(request: NextRequest) {
  const query = normalizeSearchQuery(request.nextUrl.searchParams.get("q"));

  if (!query) return NextResponse.json({ results: emptySearchResults() });

  const results = await withDb((db) => searchAll(db, query));

  return NextResponse.json({ results });
}
