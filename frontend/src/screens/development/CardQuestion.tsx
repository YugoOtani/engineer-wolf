// 使うカードを選ぶ。同じ種類のカードは区別しないので、種類ごとに1つの選択肢にして枚数を添える

import type { PrivateView } from '../../api.ts';
import { OptionList } from '../../components/OptionList.tsx';
import { CARD_DESCRIPTIONS, CARD_LABELS } from '../../labels.ts';

type CardKind = PrivateView['hand'][number];

interface Props {
  hand: PrivateView['hand'];
  selected: CardKind | null;
  onSelect: (card: CardKind) => void;
}

export function CardQuestion({ hand, selected, onSelect }: Props) {
  return (
    <OptionList
      options={countByKind(hand).map(([kind, count]) => ({
        key: kind,
        label: `${CARD_LABELS[kind]} ×${count}`,
        description: CARD_DESCRIPTIONS[kind],
        selected: kind === selected,
      }))}
      onSelect={onSelect}
    />
  );
}

/** 手札を種類ごとにまとめ、枚数を数える */
function countByKind(hand: readonly CardKind[]): [CardKind, number][] {
  const counts = new Map<CardKind, number>();
  for (const kind of hand) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return [...counts];
}
