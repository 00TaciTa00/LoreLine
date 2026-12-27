"use client";

import { useParams } from "next/navigation";

import {
  WorldBottomNav,
  WorldSidebar,
  WorldTopBar,
} from "@/components/world/WorldNav";

/**
 * 세계관 안의 모든 화면(타임라인·시간·공간·인물)이 쓰는 틀.
 *
 * 넓은 화면은 왼쪽 사이드바 + 본문, 좁은 화면은 윗줄 + 본문 + 하단 메뉴다.
 * 세 조각은 각자 화면 너비에 따라 자기를 숨기므로 여기서는 늘 다 그린다.
 *
 * 본문(main)은 overflow-hidden으로 높이를 가두고, 스크롤은 각 페이지가
 * 자기 안에서 한다. 격자의 고정 머릿행이 이 높이에 기댄다(app/layout.tsx 참고).
 */
export default function WorldLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ worldId: string }>();
  const worldId = Number(params.worldId);

  return (
    <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
      <WorldTopBar worldId={worldId} />
      <WorldSidebar worldId={worldId} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {children}
      </main>
      <WorldBottomNav worldId={worldId} />
    </div>
  );
}
