// ブランチに出す行。選んでいる出し先に印を付け、選んでいるカードで増える進捗の見込みを重ねる

import type { SharedView } from '../../api.ts';
import { CARD_PROGRESS } from '../../labels.ts';
import type { BranchRow } from '../game/Branches.tsx';
import type { Draft } from './draft.ts';

export function previewRows(areas: SharedView['areas'], draft: Pick<Draft, 'card' | 'area'>): BranchRow[] {
  return areas.map((a) => {
    const selected = a.area === draft.area;
    const gain = selected && draft.card !== null ? CARD_PROGRESS[draft.card] : 0;
    return { area: a.area, required: a.required, done: a.done, selected, preview: a.done + gain };
  });
}
