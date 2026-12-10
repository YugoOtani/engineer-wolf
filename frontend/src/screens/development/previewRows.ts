// ブランチに出す行。選んでいる出し先に印を付け、選んでいるカードで増える進捗の見込みを重ねる

import type { PrivateView, SharedView } from '../../api.ts';
import { CARD_PROGRESS, SPECIALTY_AREA, isImplementation } from '../../labels.ts';
import type { BranchRow } from '../game/Branches.tsx';
import type { Draft } from './draft.ts';

export function previewRows(areas: SharedView['areas'], draft: Pick<Draft, 'card' | 'area'>, me: PrivateView): BranchRow[] {
  const specialty = me.specialty ?? me.role;
  return areas.map((a) => {
    const selected = a.area === draft.area;
    const specialized = me.role === 'FULLSTACK' || Object.entries(SPECIALTY_AREA)
      .some(([role, area]) => role === specialty && area === a.area);
    const gain = selected && draft.card !== null
      ? CARD_PROGRESS[draft.card] + (specialized && isImplementation(draft.card) ? 1 : 0) : 0;
    return { area: a.area, required: a.required, done: a.done, selected, preview: a.done + gain };
  });
}
