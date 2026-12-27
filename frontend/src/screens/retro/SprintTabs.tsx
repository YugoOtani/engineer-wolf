import type { SharedView } from '../../api.ts';

interface Props {
  progress: SharedView['progress'];
  current: number;
  onSelect: (sprint: number) => void;
}

export function SprintTabs({ progress, current, onSelect }: Props) {
  return (
    <nav className="sprint-tabs" aria-label="スプリント">
      {progress.map(({ sprint }) => (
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
