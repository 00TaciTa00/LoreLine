import { describe, expect, it } from "vitest";

import packageJson from "../package.json";
import {
  formatNoteDate,
  hasUnseenUpdate,
  LATEST_VERSION,
  UPDATE_NOTES,
  UPDATE_TAG_LABELS,
} from "./updates";

describe("UPDATE_NOTES", () => {
  it("맨 위 노트의 버전이 package.json의 버전과 같다", () => {
    // 버전을 올리고 노트를 안 쓰거나, 노트만 쓰고 버전을 안 올리면 여기서 걸린다.
    expect(UPDATE_NOTES[0].version).toBe(packageJson.version);
    expect(LATEST_VERSION).toBe(packageJson.version);
  });

  it("최신순으로 놓여 있다", () => {
    const dates = UPDATE_NOTES.map((note) => note.date);

    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("날짜는 YYYY-MM-DD이고 실제로 있는 날이다", () => {
    for (const note of UPDATE_NOTES) {
      expect(note.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // 2월 30일 같은 날짜는 Date가 3월로 넘겨 버린다.
      expect(
        new Date(`${note.date}T00:00:00Z`).toISOString().slice(0, 10),
      ).toBe(note.date);
    }
  });

  it("버전이 겹치지 않는다", () => {
    const versions = UPDATE_NOTES.map((note) => note.version);

    expect(new Set(versions).size).toBe(versions.length);
  });

  it("노트마다 제목과 항목이 하나 이상 있다", () => {
    for (const note of UPDATE_NOTES) {
      expect(note.title.trim()).not.toBe("");
      expect(note.items.length).toBeGreaterThan(0);
      for (const item of note.items) {
        expect(item.text.trim()).not.toBe("");
        expect(UPDATE_TAG_LABELS[item.tag]).toBeDefined();
      }
    }
  });
});

describe("hasUnseenUpdate", () => {
  it("본 적이 없으면 새 소식이 있다", () => {
    expect(hasUnseenUpdate("0.2.0", null)).toBe(true);
  });

  it("마지막으로 본 버전이 최신이면 새 소식이 없다", () => {
    expect(hasUnseenUpdate("0.2.0", "0.2.0")).toBe(false);
  });

  it("마지막으로 본 버전이 최신과 다르면 새 소식이 있다", () => {
    expect(hasUnseenUpdate("0.2.0", "0.1.0")).toBe(true);
  });

  it("저장된 값이 엉뚱해도 새 소식이 있는 것으로 본다", () => {
    expect(hasUnseenUpdate("0.2.0", "")).toBe(true);
    expect(hasUnseenUpdate("0.2.0", "dark")).toBe(true);
  });
});

describe("formatNoteDate", () => {
  it("연월일을 한글로 적는다", () => {
    expect(formatNoteDate("2026-12-27")).toBe("2026년 12월 27일");
  });

  it("한 자리 달과 날은 0을 뗀다", () => {
    expect(formatNoteDate("2026-08-05")).toBe("2026년 8월 5일");
  });
});
