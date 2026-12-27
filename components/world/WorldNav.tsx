"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { SearchButton } from "@/components/search/GlobalSearch";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useCharacters } from "@/lib/query/characters";
import { useEras } from "@/lib/query/eras";
import { useEvents } from "@/lib/query/events";
import { usePlaces } from "@/lib/query/places";
import { useWorld, useWorlds } from "@/lib/query/worlds";
import {
  currentSection,
  switchWorldHref,
  worldNavItems,
  type WorldNavItem,
  type WorldSection,
} from "@/lib/world-nav";

/**
 * 메뉴 네 개와 지금 보고 있는 메뉴.
 *
 * 개수는 각 페이지가 이미 쓰는 조회를 그대로 구독해서 얻는다. 같은 키라
 * 요청이 늘지 않고, 페이지에서 항목을 만들거나 지우면 개수도 같이 바뀐다.
 */
function useWorldNav(worldId: number): {
  items: WorldNavItem[];
  active: WorldSection | null;
} {
  const pathname = usePathname();
  const { data: events } = useEvents(worldId);
  const { data: eras } = useEras(worldId);
  const { data: places } = usePlaces(worldId);
  const { data: characters } = useCharacters(worldId);

  return {
    items: worldNavItems(worldId, {
      timeline: events?.length,
      eras: eras?.length,
      places: places?.length,
      characters: characters?.length,
    }),
    active: currentSection(pathname, worldId),
  };
}

function ChevronDown() {
  return (
    <svg
      aria-hidden
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-zinc-600 dark:text-zinc-400"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/**
 * 세계관 전환 단추.
 *
 * 지금 세계관의 이름을 보여 주고, 누르면 다른 세계관으로 가는 링크가 펼쳐진다.
 * 메뉴(role="menu")가 아니라 펼치는 링크 목록으로 둔다. 메뉴 역할을 붙이면
 * 화살표 키 이동까지 직접 만들어야 하는데, 링크 목록은 Tab만으로 충분하다.
 *
 * @param variant "box"는 사이드바의 테두리 있는 단추, "title"은 좁은 화면
 *   윗줄에서 제목처럼 보이는 단추.
 */
function WorldSwitcher({
  worldId,
  variant,
}: {
  worldId: number;
  variant: "box" | "title";
}) {
  const pathname = usePathname();
  const { data: world, isLoading } = useWorld(worldId);
  const { data: worlds } = useWorlds();

  const [open, setOpen] = useState(false);
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // 바깥을 누르면 닫는다. 화면을 덮는 투명 막을 깔지 않는 이유: 타임라인의
  // 컨트롤 바가 더 높은 레이어(z-30)라 막 위로 올라와, 그쪽을 누르면 닫히지
  // 않은 채 단추가 눌린다.
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const name = world?.name ?? (isLoading ? "불러오는 중..." : "세계관");

  return (
    <div
      ref={rootRef}
      className={variant === "title" ? "relative min-w-0 flex-1" : "relative"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          // 이 Esc는 목록을 닫는 데 썼다. 열려 있는 사건 편집 패널까지
          // 닫히지 않게 표시를 남긴다.
          e.preventDefault();
          setOpen(false);
          // 닫힌 목록 안에 있던 포커스가 사라지지 않게 단추로 돌려놓는다.
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={listId}
        className={
          variant === "title"
            ? "flex h-11 max-w-full items-center gap-1.5 text-left text-xl font-bold text-zinc-900 dark:text-zinc-50"
            : "flex h-11 w-full items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-left text-sm font-bold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-800"
        }
      >
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="sr-only">, 세계관 바꾸기</span>
        <ChevronDown />
      </button>

      {open && (
        <div
          id={listId}
          // 사이드바에서는 단추 너비에 맞춘다. 더 넓으면 본문 쪽으로 삐져나가
          // 타임라인의 컨트롤 바에 가려진다.
          className={`absolute top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 ${
            variant === "title" ? "left-0 w-64 max-w-[80vw]" : "inset-x-0"
          }`}
        >
          {!worlds && (
            <p className="px-3 py-2 text-sm text-zinc-500">불러오는 중...</p>
          )}
          {worlds?.map((w) => {
            const isCurrent = w.id === worldId;
            return (
              <Link
                key={w.id}
                href={switchWorldHref(pathname, worldId, w.id)}
                onClick={() => setOpen(false)}
                aria-current={isCurrent ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                  isCurrent
                    ? "font-bold text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <span className="min-w-0 flex-1 break-words">{w.name}</span>
                {isCurrent && (
                  <span className="shrink-0 text-xs font-normal text-zinc-500">
                    지금
                  </span>
                )}
              </Link>
            );
          })}
          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            세계관 목록
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * 넓은 화면의 왼쪽 사이드바.
 *
 * 좁은 화면에서는 숨기고 WorldTopBar와 WorldBottomNav가 같은 일을 한다.
 * display:none이라 접근성 트리에서도 빠지므로 메뉴가 두 번 읽히지 않는다.
 */
export function WorldSidebar({ worldId }: { worldId: number }) {
  const { items, active } = useWorldNav(worldId);

  return (
    <nav
      aria-label="세계관 메뉴"
      className="hidden w-56 shrink-0 flex-col gap-1 border-r border-zinc-200 bg-zinc-50 px-3.5 py-4 md:flex dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      <Link
        href="/"
        className="px-2.5 pb-3.5 pt-1 text-lg font-bold text-zinc-900 hover:text-zinc-600 dark:text-zinc-50 dark:hover:text-zinc-300"
      >
        Loreline
      </Link>

      <div className="mb-3">
        <WorldSwitcher worldId={worldId} variant="box" />
      </div>

      {items.map((item) => {
        const isActive = item.section === active;
        return (
          <Link
            key={item.section}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-11 items-center rounded-lg px-3 text-sm transition-colors ${
              isActive
                ? "bg-zinc-900 font-bold text-white dark:bg-zinc-50 dark:text-zinc-900"
                : "text-zinc-900 hover:bg-zinc-200/60 dark:text-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            <span className="flex-1">{item.label}</span>
            {item.count !== undefined && (
              <span
                className={
                  isActive ? undefined : "text-zinc-500 dark:text-zinc-400"
                }
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}

      <div className="mt-auto pt-3">
        <ThemeToggle />
      </div>
    </nav>
  );
}

/**
 * 좁은 화면의 윗줄. 세계관 이름이 곧 전환 단추다.
 *
 * 펼친 목록이 본문 위로 내려오므로 타임라인의 컨트롤 바(z-30)보다 위 레이어에
 * 둔다. 모달(z-50)보다는 아래다.
 */
export function WorldTopBar({ worldId }: { worldId: number }) {
  return (
    <header className="relative z-40 flex items-center gap-2 pb-1.5 pl-4 pr-2 pt-2.5 md:hidden">
      <WorldSwitcher worldId={worldId} variant="title" />
      <SearchButton />
      <ThemeToggle />
    </header>
  );
}

/** 좁은 화면의 하단 메뉴. 엄지가 닿는 자리에 메뉴 네 개를 고정한다. */
export function WorldBottomNav({ worldId }: { worldId: number }) {
  const { items, active } = useWorldNav(worldId);

  return (
    <nav
      aria-label="하단 메뉴"
      // 홈 막대가 있는 기기에서 메뉴가 그 밑에 깔리지 않게 아래를 띄운다.
      className="grid shrink-0 grid-cols-4 border-t border-zinc-200 bg-background pb-[env(safe-area-inset-bottom)] md:hidden dark:border-zinc-800"
    >
      {items.map((item) => {
        const isActive = item.section === active;
        return (
          <Link
            key={item.section}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-16 flex-col items-center justify-center gap-1.5 text-xs ${
              isActive
                ? "font-bold text-zinc-900 dark:text-zinc-50"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            {/* 지금 메뉴를 굵기뿐 아니라 막대로도 표시한다 */}
            <span
              aria-hidden
              className={`h-[3px] w-5 rounded-sm ${
                isActive ? "bg-zinc-900 dark:bg-zinc-50" : "bg-transparent"
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
