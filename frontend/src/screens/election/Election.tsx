import { useState } from 'react';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Panel } from '../../components/Panel.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import type { SprintScreenProps } from '../game/sprintScreenProps.ts';
import { useGameCommand } from '../game/useGameCommand.ts';
import { VoteResultSheet } from '../game/VoteResultSheet.tsx';

export function Election({ session, shared, me, onChanged, onLeave }: SprintScreenProps) {
  const [target, setTarget] = useState('');
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const election = shared.election;
  if (!election) return null;
  const candidates = shared.players.filter((player) => election.candidates.includes(player.id));
  return (
    <GameScreen {...{ session, shared, me, onLeave }} phaseLabel={election.runoff ? 'PM再投票' : 'PM選出'}
      status={`投票 ${election.voteCount}/${shared.players.length}`}>
      <Panel title="PM候補">
        {me.vote ? <p>投票済み：{candidates.find((player) => player.id === me.vote)?.name}</p> : (
          <form className="phase-form" onSubmit={(event) => { event.preventDefault(); void send({ kind: 'VOTE', target }); }}>
            <label>このスプリントのPM
              <select required value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">選択してください</option>
                {candidates.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
              </select>
            </label>
            <button className="button-primary" disabled={!target || pending}>投票する</button>
            <ErrorMessage message={error} />
          </form>
        )}
      </Panel>
      {election.runoff && <VoteResultSheet shared={shared} session={session} />}
    </GameScreen>
  );
}
