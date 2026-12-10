// そのスプリントを終えた時点の、開発領域ごとの進捗（§10 全員に公開）。
// 前のスプリントの終わりまでの分を before にして、そのスプリントで増えた分を濃く見せ、右上に「+2」のように出す

import type { SharedView } from '../../api.ts';
import type { BranchRow } from '../game/Branches.tsx';

type Area = SharedView['areas'][number]['area'];

export function sprintRows(areas: SharedView['areas'], progress: SharedView['progress'], sprint: number): BranchRow[] {
  const now = doneAt(progress, sprint);
  const before = doneAt(progress, sprint - 1);
  return areas.map((a) => {
    const done = now.get(a.area) ?? a.done;
    const gained = done - (before.get(a.area) ?? 0);
    return {
      area: a.area,
      required: a.required,
      done,
      before: before.get(a.area) ?? 0,
      ...(gained > 0 && { status: { text: `+${gained}`, tone: 'good' as const } }),
    };
  });
}

/** そのスプリントを終えた時点の進捗。まだない（0 番目のスプリント）なら空 */
export function doneAt(progress: SharedView['progress'], sprint: number): Map<Area, number> {
  return new Map(progress.find((p) => p.sprint === sprint)?.areas.map((a) => [a.area, a.done] as const));
}
