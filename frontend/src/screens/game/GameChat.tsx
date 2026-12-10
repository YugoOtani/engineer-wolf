import { useState } from 'react';
import type { SharedView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';
import { useGameCommand } from './useGameCommand.ts';

interface Props {
  shared: SharedView;
  session: Session;
  onChanged: () => void;
}

export function GameChat({ shared, session, onChanged }: Props) {
  const [message, setMessage] = useState('');
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const names = new Map(shared.players.map((player) => [player.id, player.name]));
  const last = shared.chat.at(-1);

  async function submit() {
    if (await send({ kind: 'CHAT', message })) setMessage('');
  }

  return (
    <details className="sprint-details">
      <summary>チャット{last && <span className="chat-summary">　{names.get(last.playerId)}：{last.message}</span>}</summary>
      <ol className="chat-log">
        {[...shared.chat].reverse().map((entry) => (
          <li key={entry.id}><strong>{names.get(entry.playerId)}</strong>　{entry.message}</li>
        ))}
      </ol>
      <form className="phase-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input aria-label="全員へのメッセージ" placeholder="全員へのメッセージ" maxLength={200}
          value={message} disabled={pending} onChange={(event) => setMessage(event.target.value)} />
        <button className="button-secondary" disabled={pending || !message.trim()}>送信</button>
        <ErrorMessage message={error} />
      </form>
    </details>
  );
}
