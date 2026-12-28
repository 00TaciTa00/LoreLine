import type { EraShare } from "@/lib/timeline/era-summary";

const CAPTION_ID = "era-share-caption";

/**
 * 연표 전체에서 각 기간이 사건을 얼마나 차지하는지 보이는 한 줄 막대.
 *
 * 조각의 너비가 사건 수에 비례한다. 수는 화면에 적지 않고(바로 아래 카드에
 * 있다) 낭독기와 마우스 설명에만 남긴다.
 */
export function EraShareBar({ shares }: { shares: EraShare[] }) {
  // 사건이 하나도 없으면 나눌 것이 없다.
  if (shares.length === 0) return null;

  return (
    <div>
      <p
        id={CAPTION_ID}
        className="mb-2 text-xs text-zinc-500 dark:text-zinc-400"
      >
        연표 전체에서 각 기간이 차지하는 사건 비중
      </p>
      <ul aria-labelledby={CAPTION_ID} className="flex gap-1">
        {shares.map((share) => (
          <li
            key={share.key}
            title={`${share.name} ${share.count}건`}
            className="min-w-0"
            // 0을 기준 너비로 두어야 이름 길이와 상관없이 수에만 비례한다.
            style={{ flex: `${share.count} 1 0px` }}
          >
            <div
              className="h-3 rounded-md bg-zinc-300 dark:bg-zinc-600"
              style={share.color ? { backgroundColor: share.color } : undefined}
            />
            {/*
              relative가 없으면 sr-only(position:absolute)가 truncate에 잘리지
              않고 긴 이름의 끝자리에 남아 문서를 옆으로 넓힌다. 그러면
              모바일에서 화면에 고정된 모달까지 넓어져 오른쪽이 잘린다.
            */}
            <p className="relative mt-1.5 truncate text-xs font-bold text-zinc-900 dark:text-zinc-50">
              {share.name}
              <span className="sr-only"> {share.count}건</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
