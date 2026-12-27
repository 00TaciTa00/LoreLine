type EntityChipProps =
  | { kind: "place"; name: string }
  | { kind: "character"; name: string; color: string };

/**
 * 사건에 딸린 공간·인물을 나타내는 작은 표시.
 *
 * 공간은 네모난 테두리 칩, 인물은 색 점이 있는 둥근 칩이다. 둘이 한 줄에
 * 섞여 나오므로 모양으로 갈라 본다. 색으로만 가르면 색을 구분하기 어려운
 * 사람에게는 같은 것으로 보인다.
 *
 * 목록과 공간별/인물별 격자가 같은 모양을 쓰도록 여기 모은다.
 * 격자 열은 13rem까지 좁아지므로 이름이 길면 잘라낸다.
 */
export function EntityChip(props: EntityChipProps) {
  if (props.kind === "place") {
    return (
      <span
        title={props.name}
        className="inline-flex max-w-full items-center rounded border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-200"
      >
        <span className="truncate">{props.name}</span>
      </span>
    );
  }

  return (
    <span
      title={props.name}
      // 테두리는 투명하게 두어 공간 칩과 높이를 맞춘다.
      className="inline-flex max-w-full items-center gap-[5px] rounded-full border border-transparent bg-zinc-100 px-2 py-0.5 text-xs text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200"
    >
      <span
        className="h-[7px] w-[7px] shrink-0 rounded-full"
        style={{ backgroundColor: props.color }}
      />
      <span className="truncate">{props.name}</span>
    </span>
  );
}
