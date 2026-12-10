// 使うカードを選ぶ。同じ種類のカードが複数あっても、手札の1枚ずつを選択肢にする

import type { PrivateView } from '../../api.ts';
import { OptionList } from '../../components/OptionList.tsx';
import { CARD_DESCRIPTIONS, CARD_LABELS } from '../../labels.ts';

interface Props {
  hand: PrivateView['hand'];
  /** 選んでいるカードの手札での位置 */
  selected: number | null;
  onSelect: (slot: number) => void;
}

export function CardQuestion({ hand, selected, onSelect }: Props) {
  return (
    <OptionList
      options={hand.map((kind, slot) => ({
        key: String(slot),
        label: CARD_LABELS[kind],
        description: CARD_DESCRIPTIONS[kind],
        selected: slot === selected,
      }))}
      onSelect={(key) => onSelect(Number(key))}
    />
  );
}
