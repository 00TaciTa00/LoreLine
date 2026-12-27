"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

import {
  getUnseenUpdateServerSnapshot,
  getUnseenUpdateSnapshot,
  markUpdatesSeen,
  subscribeSeenUpdate,
} from "@/lib/updates-seen";

/**
 * 머리줄의 "업데이트 노트" 링크.
 *
 * 아직 안 본 노트가 있으면 빨간 점을 붙인다. 노트 페이지를 열어 보면 사라진다.
 *
 * @param current 지금 그 페이지에 있는지. 그때는 점을 붙이지 않는다.
 */
export function UpdatesLink({ current = false }: { current?: boolean }) {
  const hasUnseen = useSyncExternalStore(
    subscribeSeenUpdate,
    getUnseenUpdateSnapshot,
    getUnseenUpdateServerSnapshot,
  );

  return (
    <Link
      href="/updates"
      aria-current={current ? "page" : undefined}
      className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-3.5 text-sm text-zinc-900 dark:text-zinc-50 ${
        current
          ? "bg-zinc-100 font-bold dark:bg-zinc-800"
          : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
      }`}
    >
      업데이트 노트
      {hasUnseen && !current && (
        <>
          <span
            aria-hidden="true"
            className="h-[7px] w-[7px] rounded-full bg-red-500"
          />
          {/* 점은 색으로만 뜻을 전한다. 화면 낭독기에는 글로 알린다. */}
          <span className="sr-only">(새 소식 있음)</span>
        </>
      )}
    </Link>
  );
}

/**
 * 노트 페이지에 두는 표시기. 화면에는 아무것도 그리지 않고, 페이지가 열리면
 * 지금의 최신 노트까지 봤다고 적어 둔다.
 *
 * 페이지 자체는 서버에서 그리는 글이라, 브라우저에서만 할 수 있는 이 일만
 * 떼어 냈다.
 */
export function MarkUpdatesSeen() {
  useEffect(() => {
    markUpdatesSeen();
  }, []);

  return null;
}
