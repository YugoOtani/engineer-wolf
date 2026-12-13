// 交換する手札を選ぶ（同じカードは続けて並べる）。選ぶとすぐに交換し、onExchanged を呼ぶ。「やめる」でカードの選択に戻る

import type { PrivateView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { OptionList } from '../../components/OptionList.tsx';
import { CARD_LABELS, handOrder } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  session: Session;
  turn: number;
  hand: PrivateView['hand'];
  onExchanged: () => void;
  onCancel: () => void;
}

export function ExchangeQuestion({ session, turn, hand, onExchanged, onCancel }: Props) {
  const { send, pending, error } = useGameCommand(session, turn, onExchanged);
  return (
    <>
      <OptionList
        options={[
          ...handOrder(hand).flatMap((slot) => {
            const kind = hand[slot];
            return kind ? [{ key: String(slot), label: `${CARD_LABELS[kind]}を捨てて引き直す`, disabled: pending }] : [];
          }),
          { key: 'cancel', label: 'やめる', disabled: pending },
        ]}
        onSelect={(key) => (key === 'cancel' ? onCancel() : void send({ kind: 'EXCHANGE', slot: Number(key) }))}
      />
      <ErrorMessage message={error} />
    </>
  );
}
