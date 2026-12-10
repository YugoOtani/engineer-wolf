import type { PrivateView, SharedView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  shared: SharedView;
  me: PrivateView;
  session: Session;
  onChanged: () => void;
}

export function ApprovalForm({ shared, me, session, onChanged }: Props) {
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const restricted = shared.players.filter((player) => !player.canMerge);
  if (restricted.length === 0 || !shared.players.find((p) => p.id === session.playerId)?.canMerge) return null;

  return (
    <div className="phase-form">
      <p>このスプリントの実装・修正を反映できるようにします。</p>
      {restricted.map((player) => {
        const approved = me.approved.includes(player.id);
        return <button key={player.id} type="button" className="button-secondary" disabled={approved || pending}
          onClick={() => void send({ kind: 'APPROVE', target: player.id })}>
          {player.name}を{approved ? '承認済み' : '承認する'}
        </button>;
      })}
      <ErrorMessage message={error} />
    </div>
  );
}
