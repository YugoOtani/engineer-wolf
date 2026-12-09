// 開発領域ごとの最終的な進捗と残存バグ数（§12）を、ブランチの行にする

import type { SharedView } from '../../api.ts';
import type { BranchRow } from '../game/Branches.tsx';

export function finalRows(areas: SharedView['areas'], result: NonNullable<SharedView['result']>): BranchRow[] {
  const bugs = new Map(result.areas.map((a) => [a.area, a.bugs]));
  return areas.map((a) => {
    const count = bugs.get(a.area) ?? 0;
    return {
      area: a.area,
      required: a.required,
      done: a.done,
      status: { text: count === 1 ? '1 bug' : `${count} bugs`, tone: count === 0 ? 'good' : 'bug' },
    };
  });
}
