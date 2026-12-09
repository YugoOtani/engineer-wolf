// そのスプリントで、開発領域ごとに進んだ分（「+」の数で出す）。
// CI/CD を終えた時点の進捗を、前のスプリントと比べて出す

import type { SharedView } from '../../api.ts';
import { AREA_CODES } from '../../labels.ts';
import { doneAt } from './sprintRows.ts';

interface Props {
  areas: SharedView['areas'];
  progress: SharedView['progress'];
  sprint: number;
}

export function DiffStat({ areas, progress, sprint }: Props) {
  const now = doneAt(progress, sprint);
  const before = doneAt(progress, sprint - 1);
  return (
    <div className="diffstat">
      {areas.map((a) => {
        const gained = (now.get(a.area) ?? 0) - (before.get(a.area) ?? 0);
        return (
          <span key={a.area} className={`diffstat-row lane-${a.area}`}>
            <span className="diffstat-name">{AREA_CODES[a.area]}</span>
            <span className="diffstat-sep">|</span>
            <span className={gained > 0 ? 'diffstat-count is-gained' : 'diffstat-count'}>
              {gained > 0 ? `+${gained}` : '0'}
            </span>
            <span className="diffstat-bar" aria-hidden="true">
              {'+'.repeat(Math.max(0, gained))}
            </span>
          </span>
        );
      })}
    </div>
  );
}
