// ゲームを作るボタン。作った人がホストになる

import { useState, type SubmitEvent } from 'react';

import { api } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';

interface Props {
  name: string;
  onEnter: (session: Session) => void;
}

export function CreateGameForm({ name, onEnter }: Props) {
  const [error, setError] = useState<string | null>(null);

  async function createGame(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await api.games.$post({ json: { name } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter(await res.json());
  }

  return (
    <form className="form" onSubmit={createGame}>
      <button type="submit" className="button-primary">
        ゲームを作る
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}
