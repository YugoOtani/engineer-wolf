// 最後の確認。答えを一覧で見せ、提出するか、最初から選び直すかを選ぶ。答えていない質問があれば提出できない

import { OptionList } from '../../components/OptionList.tsx';
import { ReviewList } from '../../components/ReviewList.tsx';
import type { Draft } from './draft.ts';
import { reviewItems } from './reviewItems.ts';

interface Props {
  draft: Draft;
  isSpy: boolean;
  onSubmit: () => void;
  onRestart: () => void;
}

export function SubmitQuestion({ draft, isSpy, onSubmit, onRestart }: Props) {
  const items = reviewItems(draft, isSpy);
  return (
    <>
      <ReviewList items={items} />
      <OptionList
        options={[
          { key: 'submit', label: draft.pass ? 'パスする' : '提出する', disabled: items.some((item) => item.value === null) },
          { key: 'restart', label: '最初から選び直す' },
        ]}
        onSelect={(key) => (key === 'submit' ? onSubmit() : onRestart())}
      />
    </>
  );
}
