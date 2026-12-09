// 開発領域ごとの進捗と必要工数、このスプリントで進んだ分（§3、§10 全員に公開）。
// 進んだ分は、CI/CD を終えた時点の進捗を前のスプリントと比べて出す

import type { SharedView } from '../../api.ts';
import { AREA_LABELS } from '../../labels.ts';

type Area = SharedView['areas'][number]['area'];

interface Props {
  areas: SharedView['areas'];
  progress: SharedView['progress'];
  sprint: number;
}

export function SprintProgress({ areas, progress, sprint }: Props) {
  const gained = gainedIn(progress, sprint);
  return (
    <>
      <p>進捗</p>
      <ul>
        {areas.map((a) => (
          <li key={a.area}>
            {AREA_LABELS[a.area]}: {a.done} / {a.required}（+{gained.get(a.area) ?? 0}）
          </li>
        ))}
      </ul>
    </>
  );
}

/** そのスプリントで、開発領域ごとに進んだ分。前のスプリントがなければ 0 から比べる */
function gainedIn(progress: SharedView['progress'], sprint: number): Map<Area, number> {
  const now = progress.find((p) => p.sprint === sprint);
  const before = new Map(progress.find((p) => p.sprint === sprint - 1)?.areas.map((a) => [a.area, a.done] as const));
  return new Map(now?.areas.map((a) => [a.area, a.done - (before.get(a.area) ?? 0)] as const));
}
