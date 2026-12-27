import type { Metadata } from "next";
import Link from "next/link";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { MarkUpdatesSeen, UpdatesLink } from "@/components/updates/UpdatesLink";
import {
  formatNoteDate,
  UPDATE_NOTES,
  UPDATE_TAG_LABELS,
  type UpdateTag,
} from "@/lib/updates";

export const metadata: Metadata = {
  title: "업데이트 노트 · Loreline",
};

/** 항목 종류의 색. 색만으로 가르지 않고 글자("새 기능" 등)를 함께 적는다. */
const TAG_CLASS: Record<UpdateTag, string> = {
  new: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  improved: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  fixed:
    "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
};

/**
 * 업데이트 노트. 무엇이 새로 생기고 바뀌었는지를 버전별로, 최신순으로 적는다.
 *
 * 내용은 lib/updates.ts에 있다. 바뀌지 않는 글이라 서버에서 그린다.
 */
export default function UpdatesPage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <MarkUpdatesSeen />

      <header className="flex flex-wrap items-center gap-4 border-b border-zinc-200 bg-white px-4 py-4 sm:px-10 dark:border-zinc-800 dark:bg-zinc-900/40">
        <Link
          href="/"
          className="text-xl font-bold text-zinc-900 dark:text-zinc-50"
        >
          Loreline
        </Link>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <UpdatesLink current />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[860px] px-4 pt-8 pb-16 sm:px-10 sm:pt-11">
        <Link
          href="/"
          className="text-[13px] text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          ← 세계관 목록
        </Link>
        <h1 className="mt-2.5 mb-1.5 text-[28px] leading-tight font-bold text-zinc-900 dark:text-zinc-50">
          업데이트 노트
        </h1>
        <p className="mb-8 text-sm text-zinc-600 dark:text-zinc-400">
          Loreline에 추가되고 바뀐 것들을 최신순으로 적습니다.
        </p>

        {UPDATE_NOTES.map((note, index) => {
          const headingId = `note-${note.version}`;

          return (
            <article
              key={note.version}
              aria-labelledby={headingId}
              className="flex flex-wrap gap-x-8 gap-y-3 border-t border-zinc-200 py-7 dark:border-zinc-800"
            >
              <div className="flex-[0_0_150px]">
                <p className="flex items-center gap-2">
                  <span className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {note.version}
                  </span>
                  {index === 0 && (
                    <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-zinc-50 dark:text-zinc-900">
                      최신
                    </span>
                  )}
                </p>
                <time
                  dateTime={note.date}
                  className="mt-1 block text-[13px] text-zinc-600 dark:text-zinc-400"
                >
                  {formatNoteDate(note.date)}
                </time>
              </div>

              <div className="min-w-0 flex-[1_1_420px] rounded-[14px] border border-zinc-200 bg-white px-6 py-[22px] dark:border-zinc-800 dark:bg-zinc-900">
                <h2
                  id={headingId}
                  className={`text-xl font-bold text-zinc-900 dark:text-zinc-50 ${
                    note.summary ? "mb-1.5" : "mb-[18px]"
                  }`}
                >
                  {note.title}
                </h2>
                {note.summary && (
                  <p className="mb-[18px] text-sm leading-[1.6] text-zinc-600 dark:text-zinc-400">
                    {note.summary}
                  </p>
                )}
                <ul className="flex flex-col gap-3">
                  {note.items.map((item) => (
                    <li key={item.text} className="flex items-baseline gap-3">
                      <span
                        className={`w-[52px] shrink-0 rounded py-0.5 text-center text-xs font-bold ${TAG_CLASS[item.tag]}`}
                      >
                        {UPDATE_TAG_LABELS[item.tag]}
                      </span>
                      <span className="text-sm leading-[1.6] text-zinc-900 dark:text-zinc-100">
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </main>
    </div>
  );
}
