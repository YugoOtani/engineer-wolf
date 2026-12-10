import { useState } from 'react';
import type { GameCommand, PrivateView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Panel } from '../../components/Panel.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import type { SprintScreenProps } from '../game/sprintScreenProps.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

type Manage = Extract<GameCommand, { kind: 'MANAGE' }>;
const TARGET_LABELS: Partial<Record<NonNullable<PrivateView['role']>, string>> = {
  IT: '監視対象', SECURITY: '保護対象', CRACKER: 'クラッキング対象',
};

export function Management({ session, shared, me, onChanged, onLeave }: SprintScreenProps) {
  const [target, setTarget] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const isPm = shared.pmId === session.playerId;
  const targetLabel = me.role ? TARGET_LABELS[me.role] : undefined;
  const nextMerge = shared.players.find((player) => player.id === mergeTarget);
  const merge: Manage['merge'] = nextMerge && {
    target: nextMerge.id, change: nextMerge.canMerge ? 'REVOKE' : 'RESTORE',
  };

  return (
    <GameScreen {...{ session, shared, me, onLeave }} phaseLabel="管理"
      status={<>確定 <b>{shared.management?.confirmedCount ?? 0}/{shared.players.length}</b></>}>
      <Panel title="管理操作">
        {me.confirmed ? <p>確定済み</p> : (
          <form className="phase-form" onSubmit={(event) => {
            event.preventDefault();
            void send({ kind: 'MANAGE', target: target || undefined, merge });
          }}>
            {isPm && <label>マージ権限
              <select value={mergeTarget} onChange={(event) => setMergeTarget(event.target.value)}>
                <option value="">変更しない</option>
                {shared.players.map((player) => <option key={player.id} value={player.id}>
                  {player.name}の権限を{player.canMerge ? '剥奪' : '復元'}
                </option>)}
              </select>
            </label>}
            {targetLabel && <label>{targetLabel}
              <select value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">能力を使わない</option>
                {shared.players.filter((p) => p.id !== session.playerId || me.role === 'SECURITY')
                  .map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>}
            <button className="button-primary" disabled={pending}>確定する</button>
            <ErrorMessage message={error} />
          </form>
        )}
      </Panel>
    </GameScreen>
  );
}
