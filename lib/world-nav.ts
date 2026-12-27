/**
 * 세계관 안의 메뉴(타임라인·시간·공간·인물)와 그 주소.
 *
 * 넓은 화면의 사이드바와 좁은 화면의 하단 메뉴가 같은 목록을 쓴다. 주소를
 * 화면마다 따로 조립하면 한쪽만 고쳐져 어긋나므로 여기 한 곳에 둔다.
 */
export type WorldSection = "timeline" | "eras" | "places" | "characters";

/** 메뉴 옆에 붙일 개수. 아직 못 받은 것은 빼고 넘긴다. */
export type WorldNavCounts = Partial<Record<WorldSection, number>>;

export type WorldNavItem = {
  section: WorldSection;
  href: string;
  label: string;
  /** 아직 못 받았으면 undefined. 0과 구별한다. */
  count: number | undefined;
};

/** 메뉴 순서와 세계관 주소 뒤에 붙는 경로. 타임라인은 세계관 주소 그대로다. */
const SECTIONS: { section: WorldSection; path: string; label: string }[] = [
  { section: "timeline", path: "", label: "타임라인" },
  { section: "eras", path: "/eras", label: "시간" },
  { section: "places", path: "/places", label: "공간" },
  { section: "characters", path: "/characters", label: "인물" },
];

function worldBase(worldId: number): string {
  return `/worlds/${worldId}`;
}

export function worldNavItems(
  worldId: number,
  counts: WorldNavCounts = {},
): WorldNavItem[] {
  return SECTIONS.map(({ section, path, label }) => ({
    section,
    href: `${worldBase(worldId)}${path}`,
    label,
    count: counts[section],
  }));
}

/**
 * 지금 주소가 어느 메뉴인지. 그 세계관 밖이거나 모르는 주소면 null.
 *
 * 앞부분만 같은 주소를 걸러야 한다. "/worlds/30"은 "/worlds/3"으로 시작하지만
 * 다른 세계관이고, "/worlds/3/placeship"은 공간 메뉴가 아니다. 그래서 경계를
 * "/"로 끊어 비교한다.
 */
export function currentSection(
  pathname: string,
  worldId: number,
): WorldSection | null {
  const base = worldBase(worldId);
  // 끝의 "/"는 같은 주소로 본다.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  if (path === base) return "timeline";
  if (!path.startsWith(`${base}/`)) return null;

  const rest = path.slice(base.length);
  const found = SECTIONS.find(
    ({ path: sectionPath }) =>
      sectionPath !== "" &&
      (rest === sectionPath || rest.startsWith(`${sectionPath}/`)),
  );
  return found?.section ?? null;
}

/**
 * 다른 세계관으로 갈 때의 주소. 보고 있던 메뉴를 유지한다.
 *
 * 공간을 보다가 세계관을 바꾸면 그 세계관의 공간이 나오는 쪽이 자연스럽다.
 * 메뉴 아래 더 깊은 주소(특정 공간 등)는 다른 세계관에 없으므로 그 메뉴의
 * 첫 화면으로 보낸다.
 */
export function switchWorldHref(
  pathname: string,
  fromWorldId: number,
  toWorldId: number,
): string {
  const section = currentSection(pathname, fromWorldId) ?? "timeline";
  const path = SECTIONS.find((s) => s.section === section)?.path ?? "";
  return `${worldBase(toWorldId)}${path}`;
}
