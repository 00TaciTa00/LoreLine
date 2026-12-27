"use client";

import { useEffect, useState } from "react";

/**
 * 값이 바뀌다가 잠잠해진 뒤에야 따라오는 값.
 *
 * 글자를 칠 때마다 서버에 묻지 않으려고 쓴다. "왕궁"을 치는 동안 "ㅇ", "와",
 * "왕"…으로 요청이 줄줄이 나가는 것을 막는다.
 *
 * @param delayMs 마지막으로 바뀐 뒤 이만큼 지나야 반영한다
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
