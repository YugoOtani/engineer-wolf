// ゲームを作るフォーム。名前を入れて作る。作った人がホストになる

import { useState, type SubmitEvent } from 'react';

import { api } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { TextField } from '../../components/TextField.tsx';
import type { Session } from '../../session.ts';

interface Props {
  name: string;
  onNameChange: (name: string) => void;
  onEnter: (session: Session) => void;
}

export function CreateGameForm({ name, onNameChange, onEnter }: Props) {
  const [error, setError] = useState<string | null>(null);

  async function createGame(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const playerName = name.trim();
    const res = await api.games.$post({ json: { name: playerName } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter(await res.json());
  }

  return (
    <form className="form" onSubmit={createGame}>
      <TextField label="名前" value={name} onChange={onNameChange} autoComplete="nickname" required />
      <button type="submit" className="button-primary" disabled={name.trim() === ''}>
        ゲームを作る
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}
