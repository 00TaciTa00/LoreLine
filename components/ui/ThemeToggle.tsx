"use client";

import { useSyncExternalStore } from "react";

import {
  applyTheme,
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from "@/lib/theme";

/**
 * 라이트/다크 전환 버튼.
 *
 * 실제 테마는 <html>의 클래스에 있고(첫 페인트 전에 초기화 스크립트가 정한다)
 * 여기서는 그걸 구독해 읽기만 한다. 서버는 테마를 알 수 없어 하이드레이션
 * 전까지는 비워두고, 이후 실제 값으로 다시 그린다.
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      // 테마를 알기 전에는 눌러도 의미가 없다.
      disabled={theme === null}
      aria-label={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      title={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100 disabled:opacity-0 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
    >
      {/* 아이콘만 두므로 뜻은 aria-label과 title이 전한다 */}
      {theme !== null && (
        <svg
          aria-hidden
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {isDark ? (
            // 누르면 밝아진다: 해
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </>
          ) : (
            // 누르면 어두워진다: 달
            <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
          )}
        </svg>
      )}
    </button>
  );
}
