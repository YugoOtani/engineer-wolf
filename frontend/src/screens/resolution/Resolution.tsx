import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Panel } from '../../components/Panel.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import type { SprintScreenProps } from '../game/sprintScreenProps.ts';
import { useGameCommand } from '../game/useGameCommand.ts';
import { CrackForm } from './CrackForm.tsx';

export function Resolution({ session, shared, me, onChanged, onLeave }: SprintScreenProps) {
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  return (
    <GameScreen {...{ session, shared, me, onLeave }} phaseLabel="開発の確定">
      {!me.confirmed && me.role === 'CRACKER' && me.managementTarget && <Panel title="クラッキング">
        <CrackForm {...{ session, shared, me, onChanged }} />
      </Panel>}
      <Panel title="CI/CDの準備">
        <div className="phase-form">
          <button type="button" className="button-primary" disabled={me.confirmed || pending}
            onClick={() => void send({ kind: 'READY' })}>{me.confirmed ? '確定済み' : '確定する'}</button>
          <ErrorMessage message={error} />
        </div>
      </Panel>
    </GameScreen>
  );
}
