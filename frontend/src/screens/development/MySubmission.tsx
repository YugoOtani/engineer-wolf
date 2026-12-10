// このスプリントに自分が出したカードと作業対象。本人にだけ見える。ほかの人がそろうのを待つ

import type { PrivateView, SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ReviewList } from '../../components/ReviewList.tsx';
import { PendingPlayers } from '../game/PendingPlayers.tsx';
import { reviewItems } from './reviewItems.ts';
import { EMPTY_DRAFT } from './draft.ts';

interface Props {
  submission: NonNullable<PrivateView['submission']>;
  players: SharedView['players'];
}

export function MySubmission({ submission, players }: Props) {
  return (
    <Dock label="提出したカード" done>
      <h2 className="dock-title">
        <span className="dock-check">✔</span> 提出しました
      </h2>
      {/* 仕込み（意図的なバグ混入）は出さない。のぞき見されても、エンジニアの画面と見分けが付かないようにする */}
      <ReviewList items={reviewItems({ ...EMPTY_DRAFT, ...submission }, false)} />
      <PendingPlayers players={players} isDone={(p) => p.submitted} />
    </Dock>
  );
}
