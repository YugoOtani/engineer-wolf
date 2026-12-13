// カードを出すときに聞く質問の並び。タイミングはテストのときだけ、仕込み（意図的なバグ混入 §5.7）は産業スパイにだけ聞く。パスを選んだら出し先は聞かない

import type { QuestionTab } from '../../components/QuestionTabs.tsx';
import { isImplementation } from '../../labels.ts';
import type { Draft } from './draft.ts';

export type Step = 'card' | 'area' | 'timing' | 'inject' | 'submit';

export function questionTabs(draft: Draft, isSpy: boolean): QuestionTab<Step>[] {
  if (draft.pass) return [{ key: 'card', label: 'アクション', answered: true }, { key: 'submit', label: '提出' }];
  return [
    { key: 'card', label: 'アクション', answered: draft.card !== null },
    { key: 'area', label: draft.card === 'REVIEW' ? '対象コミット' : '出し先',
      answered: draft.card === 'REVIEW' ? draft.commitId !== null : draft.area !== null },
    ...(draft.card === 'TEST' ? [{ key: 'timing', label: 'タイミング', answered: draft.timing !== null } as const] : []),
    ...(isSpy && isImplementation(draft.card) ? [{ key: 'inject', label: '仕込み', answered: draft.injectBug !== null } as const] : []),
    { key: 'submit', label: '提出' },
  ];
}
