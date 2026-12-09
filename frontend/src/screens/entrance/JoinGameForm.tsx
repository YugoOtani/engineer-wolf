// ゲームIDを入れて参加するフォーム

import { useState, type SubmitEvent } from 'react';

import { api } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { TextField } from '../../components/TextField.tsx';
import type { Session } from '../../session.ts';

interface Props {
  name: string;
  onEnter: (session: Session) => void;
}

export function JoinGameForm({ name, onEnter }: Props) {
  const [gameId, setGameId] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function joinGame(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await api.games[':gameId'].players.$post({ param: { gameId }, json: { name } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter(await res.json());
  }

  return (
    <form className="form" onSubmit={joinGame}>
      {/* ゲームIDは大文字だけなので、小文字で打っても大文字にする */}
      <TextField
        label="ゲームID"
        value={gameId}
        onChange={(value) => setGameId(value.toUpperCase())}
        autoCapitalize="characters"
        autoComplete="off"
      />
      <button type="submit" className="button-secondary">
        参加する
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}
