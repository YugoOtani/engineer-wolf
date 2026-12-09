// 見るスプリントを選ぶボタン（S1〜いまのスプリント）

interface Props {
  /** いまのスプリント。1 からここまでを並べる */
  count: number;
  current: number;
  onSelect: (sprint: number) => void;
}

export function SprintTabs({ count, current, onSelect }: Props) {
  return (
    <nav className="sprint-tabs" aria-label="スプリント">
      {Array.from({ length: count }, (_, i) => i + 1).map((sprint) => (
        <button
          key={sprint}
          type="button"
          className="sprint-tab"
          aria-pressed={sprint === current}
          onClick={() => onSelect(sprint)}
        >
          <span>S{sprint}</span>
        </button>
      ))}
    </nav>
  );
}
