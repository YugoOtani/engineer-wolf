// 自分の手札。作業分担を話し合うときに見る（本人にだけ見える）。同じカードは続けて並べる

import type { PrivateView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { CARD_DESCRIPTIONS, CARD_LABELS, handOrder } from '../../labels.ts';

export function MyHand({ hand }: { hand: PrivateView['hand'] }) {
  return (
    <Panel title="手札">
      <ul className="panel-list hand-list">
        {handOrder(hand).map((slot) => hand[slot]).map((card, index) => card && (
          <li key={index}>
            <span>{CARD_LABELS[card]}</span>
            <span className="hand-desc">{CARD_DESCRIPTIONS[card]}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
