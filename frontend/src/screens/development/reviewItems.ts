// 選んだ行動を「アクション → 通常実装」のような答えの一覧にする。提出前の確認と、提出したあとの表示で使う

import type { ReviewItem } from '../../components/ReviewList.tsx';
import { commitHash } from '../../commitText.ts';
import { AREA_LABELS, CARD_LABELS, TIMING_LABELS, isImplementation } from '../../labels.ts';
import type { Draft } from './draft.ts';

export function reviewItems(draft: Draft, isSpy: boolean): ReviewItem[] {
  if (draft.pass) return [{ name: 'アクション', value: 'パス' }];
  return [
    { name: 'アクション', value: draft.card === null ? null : CARD_LABELS[draft.card] },
    draft.card === 'REVIEW'
      ? { name: '対象コミット', value: draft.commitId === null ? null : commitHash(draft.commitId) }
      : { name: '出し先', value: draft.area === null ? null : AREA_LABELS[draft.area] },
    ...(draft.card === 'TEST' ? [{ name: 'タイミング', value: draft.timing === null ? null : TIMING_LABELS[draft.timing] }] : []),
    ...(isSpy && isImplementation(draft.card) ? [{ name: '仕込み', value: injectLabel(draft.injectBug) }] : []),
  ];
}

function injectLabel(injectBug: boolean | null): string | null {
  if (injectBug === null) return null;
  return injectBug ? '混入する' : '混入しない';
}
