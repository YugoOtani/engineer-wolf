// 使うカードを選ぶ。同じ種類のカードが複数あっても、手札の1枚ずつを選択肢にする。同じカードは続けて並べる。
// カードの後ろに、手札を1枚交換する（まだ交換していなければ）と、パスするを並べる

import type { PrivateView } from '../../api.ts';
import { OptionList, type Option } from '../../components/OptionList.tsx';
import { CARD_DESCRIPTIONS, CARD_LABELS, handOrder } from '../../labels.ts';

interface Props {
  hand: PrivateView['hand'];
  /** 選んでいるカードの手札での位置 */
  selected: number | null;
  passSelected: boolean;
  canExchange: boolean;
  onSelect: (slot: number) => void;
  onExchange: () => void;
  onPass: () => void;
}

export function CardQuestion({ hand, selected, passSelected, canExchange, onSelect, onExchange, onPass }: Props) {
  const cards: Option<string>[] = handOrder(hand).flatMap((slot) => {
    const kind = hand[slot];
    return kind ? [{ key: String(slot), label: CARD_LABELS[kind], description: CARD_DESCRIPTIONS[kind], selected: slot === selected }] : [];
  });
  const others: Option<string>[] = [
    ...(canExchange ? [{ key: 'exchange', label: '手札を1枚交換する', description: '1枚捨てて引き直す（1スプリント1回）' }] : []),
    { key: 'pass', label: 'パスする', description: 'カードを出さない。手札は減らない', selected: passSelected },
  ];
  return (
    <OptionList
      options={[...cards, ...others]}
      onSelect={(key) => (key === 'exchange' ? onExchange() : key === 'pass' ? onPass() : onSelect(Number(key)))}
    />
  );
}
