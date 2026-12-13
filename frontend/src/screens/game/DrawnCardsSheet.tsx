// 手札の補充で引いたカード（本人にだけ見える）を画面いっぱいに出す。右上の × で閉じる

import type { CSSProperties } from 'react';

import type { PrivateView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import { CARD_DESCRIPTIONS, CARD_LABELS, handOrder } from '../../labels.ts';

interface Props {
  sprint: number;
  drawn: PrivateView['drawn'];
  onClose: () => void;
}

export function DrawnCardsSheet({ sprint, drawn, onClose }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label="引いたカード">
      <div className="private-sheet-inner">
        <SheetHeader title={`Sprint ${sprint}`} onClose={onClose} focusClose />
        <article className="card">
          <h2 className="card-head">引いたカード</h2>
          <div className="card-body">
            {drawn.length === 0 ? <p>引いたカードはありません</p> : <DrawnCards drawn={drawn} />}
          </div>
        </article>
      </div>
    </div>
  );
}

function DrawnCards({ drawn }: { drawn: PrivateView['drawn'] }) {
  return (
    <ul className="panel-list hand-list drawn-cards">
      {handOrder(drawn).map((slot, index) => (
        <li key={slot} style={{ '--order': index } as CSSProperties}>
          <span>{CARD_LABELS[drawn[slot]!]}</span>
          <span className="hand-desc">{CARD_DESCRIPTIONS[drawn[slot]!]}</span>
        </li>
      ))}
    </ul>
  );
}
