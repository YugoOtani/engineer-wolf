// プランニング（§9 Phase 2）。進捗と手札を見て話し合い、準備完了にする。PMが決まった直後は、投票の結果を画面いっぱいに出す

import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Branches } from '../game/Branches.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import type { SprintScreenProps } from '../game/sprintScreenProps.ts';
import { useGameCommand } from '../game/useGameCommand.ts';
import { VoteResultSheet } from '../game/VoteResultSheet.tsx';
import { MyHand } from './MyHand.tsx';

export function Planning({ session, shared, me, onChanged, onLeave }: SprintScreenProps) {
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  return (
    <GameScreen {...{ session, shared, me, onLeave }} phaseLabel="プランニング">
      <Branches rows={shared.areas}
        history={{ commits: shared.commits, players: shared.players, myId: session.playerId, progress: shared.progress }} />
      <MyHand hand={me.hand} />
      <div className="screen-spacer" />
      <div className="screen-bottom">
        <button className="button-primary" type="button" disabled={me.confirmed || pending}
          onClick={() => void send({ kind: 'READY' })}>{me.confirmed ? '準備完了済み' : '準備完了'}</button>
        <ErrorMessage message={error} />
      </div>
      <VoteResultSheet shared={shared} session={session} />
    </GameScreen>
  );
}
