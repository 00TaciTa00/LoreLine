import { hasUnseenUpdate, LATEST_VERSION } from "./updates";

/** 마지막으로 업데이트 노트를 열어 본 때의 최신 버전을 적어 두는 자리 */
export const SEEN_UPDATE_STORAGE_KEY = "loreline-seen-update";

/*
 * "어디까지 봤는지"는 React 바깥(localStorage)에 있는 상태다. 테마와 같은
 * 이유로 useSyncExternalStore로 구독해 읽는다(lib/theme.ts 참고).
 */
const listeners = new Set<() => void>();

export function subscribeSeenUpdate(onChange: () => void): () => void {
  listeners.add(onChange);
  // 다른 탭에서 노트를 열어 본 경우도 따라간다.
  window.addEventListener("storage", onChange);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 아직 안 본 노트가 있는지 */
export function getUnseenUpdateSnapshot(): boolean {
  try {
    return hasUnseenUpdate(
      LATEST_VERSION,
      localStorage.getItem(SEEN_UPDATE_STORAGE_KEY),
    );
  } catch {
    // 저장소가 막힌 환경에서는 봤다는 사실을 기억할 수 없다. 그러면 점이
    // 영영 사라지지 않으므로 아예 띄우지 않는다.
    return false;
  }
}

/** 서버는 무엇을 봤는지 모른다. 점 없이 그리고, 하이드레이션 뒤에 정한다. */
export function getUnseenUpdateServerSnapshot(): boolean {
  return false;
}

/** 지금의 최신 노트까지 봤다고 적어 둔다. */
export function markUpdatesSeen(): void {
  try {
    localStorage.setItem(SEEN_UPDATE_STORAGE_KEY, LATEST_VERSION);
  } catch {
    // 적지 못해도 화면은 그대로 쓸 수 있다.
  }
  for (const listener of listeners) listener();
}
