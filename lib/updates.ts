/**
 * 업데이트 노트. 쓰는 사람에게 무엇이 새로 생기고 바뀌었는지 알린다.
 *
 * 새 버전을 낼 때 UPDATE_NOTES의 맨 위에 노트를 하나 더하고 package.json의
 * version을 같은 값으로 올린다. 둘이 어긋나면 테스트가 실패한다.
 *
 * 커밋 기록을 옮겨 적는 곳이 아니다. 쓰는 사람이 화면에서 알아챌 수 있는
 * 것만 그 사람의 말로 적는다. 테스트나 내부 구조를 고친 일은 적지 않는다.
 */

export type UpdateTag = "new" | "improved" | "fixed";

export type UpdateItem = {
  tag: UpdateTag;
  text: string;
};

export type UpdateNote = {
  /** package.json의 version과 같은 꼴 */
  version: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** 제목 아래 한두 문장. 없어도 된다. */
  summary?: string;
  items: UpdateItem[];
};

export const UPDATE_TAG_LABELS: Record<UpdateTag, string> = {
  new: "새 기능",
  improved: "개선",
  fixed: "수정",
};

/** 최신순. 맨 위가 지금 버전이다. */
export const UPDATE_NOTES: UpdateNote[] = [
  {
    version: "0.2.0",
    date: "2026-12-27",
    title: "화면 전체 개편",
    summary:
      "세계관 안의 모든 화면이 메뉴 하나로 묶였습니다. 넓은 화면에서는 왼쪽에, 좁은 화면에서는 아래에 있습니다.",
    items: [
      { tag: "new", text: "업데이트 노트 페이지" },
      {
        tag: "new",
        text: "전체 검색: 세계관·사건·인물·공간·기간을 이름으로 한 번에 찾기",
      },
      {
        tag: "new",
        text: "타임라인 흐름 보기: 인물이 언제 등장하고 어디서 누구와 만나는지를 선으로 표시",
      },
      {
        tag: "new",
        text: "공간·인물 상세: 관련 사건과 함께 등장한 인물을 한 화면에서 확인",
      },
      {
        tag: "improved",
        text: "세계관 목록이 카드로 바뀌고 사건·인물·공간·기간 수를 표시",
      },
      {
        tag: "improved",
        text: "사건 편집이 팝업 대신 오른쪽 패널로 열려 목록을 가리지 않음",
      },
      {
        tag: "improved",
        text: "시간 페이지가 기간마다 사건 수와 시점을 카드로 보여 주고, 기간별 비중을 막대로 표시",
      },
      {
        tag: "improved",
        text: "순서를 끌어서뿐 아니라 ↑↓ 단추와 키보드로도 변경. 터치 화면에서도 가능",
      },
      {
        tag: "improved",
        text: "공간별·인물별 격자에서 같은 시점의 사건을 펼쳐 순서를 확인하고 변경",
      },
      {
        tag: "improved",
        text: "휴대폰 화면에 맞춘 타임라인: 아래 메뉴와 새 사건 단추",
      },
    ],
  },
  {
    version: "0.1.0",
    date: "2026-10-11",
    title: "첫 공개",
    items: [
      { tag: "new", text: "세계관마다 사건·인물·공간·기간을 만들고 관리" },
      {
        tag: "new",
        text: "타임라인 네 가지 보기: 전체, 기간별, 공간별 격자, 인물별 격자",
      },
      {
        tag: "new",
        text: "인물별 격자에서 인물의 첫 등장부터 마지막 등장까지 선으로 연결",
      },
      {
        tag: "new",
        text: "인물·공간에서 관련 사건으로, 사건에서 인물·공간으로 따라가기",
      },
      { tag: "new", text: "사건을 끌어서 작중 순서 변경" },
      { tag: "new", text: "다크 모드" },
    ],
  },
];

export const LATEST_VERSION = UPDATE_NOTES[0].version;

/**
 * 아직 안 본 노트가 있는지.
 *
 * 마지막으로 본 버전이 최신과 같을 때만 "다 봤다"로 친다. 크기를 견주지
 * 않는다. 저장된 값이 비었거나 엉뚱해도 새 소식이 있는 쪽으로 기운다.
 * 점이 한 번 더 보이는 편이, 새 소식을 놓치는 것보다 낫다.
 *
 * @param seenVersion 마지막으로 노트를 열어 본 때의 최신 버전. 본 적이 없으면 null.
 */
export function hasUnseenUpdate(
  latestVersion: string,
  seenVersion: string | null,
): boolean {
  return seenVersion !== latestVersion;
}

/** "2026-12-27" → "2026년 12월 27일" */
export function formatNoteDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);

  return `${year}년 ${month}월 ${day}일`;
}
