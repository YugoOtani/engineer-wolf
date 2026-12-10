import { useState } from 'react';
import type { PrivateView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { CARD_LABELS } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  session: Session;
  turn: number;
  me: PrivateView;
  onChanged: () => void;
  onExchange: () => void;
}

export function HandControls({ session, turn, me, onChanged, onExchange }: Props) {
  const [slot, setSlot] = useState('');
  const { send, pending, error } = useGameCommand(session, turn, onChanged);
  return (
    <details className="sprint-details">
      <summary>手札交換・パス</summary>
      <div className="phase-form">
        {!me.exchanged && <>
          <select aria-label="交換する手札" value={slot} onChange={(event) => setSlot(event.target.value)}>
            <option value="">交換する手札を選ぶ</option>
            {me.hand.map((card, index) => <option key={index} value={index}>{index + 1}：{CARD_LABELS[card]}</option>)}
          </select>
          <button type="button" className="button-secondary" disabled={!slot || pending} onClick={async () => {
            if (await send({ kind: 'EXCHANGE', slot: Number(slot) })) onExchange();
          }}>1枚交換する</button>
        </>}
        <button type="button" className="button-quiet" disabled={pending} onClick={() => void send({ kind: 'PASS' })}>
          このスプリントはパスする
        </button>
        <ErrorMessage message={error} />
      </div>
    </details>
  );
}
