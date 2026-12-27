// 全員にチャットのメッセージを送る欄

import { useState } from 'react';

import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';
import { useGameCommand } from './useGameCommand.ts';

interface Props {
  session: Session;
  turn: number;
  onChanged: () => void;
}

export function ChatForm({ session, turn, onChanged }: Props) {
  const [message, setMessage] = useState('');
  const { send, pending, error } = useGameCommand(session, turn, onChanged);

  async function submit() {
    if (await send({ kind: 'CHAT', message })) setMessage('');
  }

  return (
    <form className="chat-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <ErrorMessage message={error} />
      <div className="chat-form-row">
        <input aria-label="全員へのメッセージ" placeholder="全員へのメッセージ" maxLength={200}
          value={message} disabled={pending} onChange={(event) => setMessage(event.target.value)} />
        <button className="button-secondary" disabled={pending || !message.trim()}>送信</button>
      </div>
    </form>
  );
}
