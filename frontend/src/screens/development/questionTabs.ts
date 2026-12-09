// カードを出すときに聞く質問の並び。仕込み（意図的なバグ混入 §5.7）は産業スパイにだけ聞く

import type { QuestionTab } from '../../components/QuestionTabs.tsx';
import type { Draft } from './draft.ts';

export type Step = 'card' | 'area' | 'inject' | 'submit';

export function questionTabs(draft: Draft, isSpy: boolean): QuestionTab<Step>[] {
  return [
    { key: 'card', label: 'アクション', answered: draft.card !== null },
    { key: 'area', label: '出し先', answered: draft.area !== null },
    ...(isSpy ? [{ key: 'inject', label: '仕込み', answered: draft.injectBug !== null } as const] : []),
    { key: 'submit', label: '提出' },
  ];
}
