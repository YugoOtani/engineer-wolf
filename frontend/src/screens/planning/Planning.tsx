import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Panel } from '../../components/Panel.tsx';
import { Branches } from '../game/Branches.tsx';
import { CommitGraph } from '../game/CommitGraph.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import { PendingPlayers } from '../game/PendingPlayers.tsx';
import type { SprintScreenProps } from '../game/sprintScreenProps.ts';
import { useGameCommand } from '../game/useGameCommand.ts';
import { MyHand } from './MyHand.tsx';

export function Planning({ session, shared, me, onChanged, onLeave }: SprintScreenProps) {
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  return (
    <GameScreen {...{ session, shared, me, onLeave }} phaseLabel="プランニング">
      <Branches rows={shared.areas} />
      <MyHand hand={me.hand} />
      <Panel title="開発方針と作業分担">
        <div className="phase-form">
          <p>進捗を確認し、今スプリントの方針を話し合ってください。</p>
          <PendingPlayers players={shared.players} isDone={(player) => player.ready} />
          <button className="button-primary" type="button" disabled={me.confirmed || pending}
            onClick={() => void send({ kind: 'READY' })}>{me.confirmed ? '準備完了済み' : '準備完了'}</button>
          <ErrorMessage message={error} />
        </div>
      </Panel>
      {shared.commits.length > 0 && <Panel title="コミット履歴">
        <CommitGraph commits={[...shared.commits].reverse()} players={shared.players} areas={shared.areas} myId={session.playerId} />
      </Panel>}
    </GameScreen>
  );
}
