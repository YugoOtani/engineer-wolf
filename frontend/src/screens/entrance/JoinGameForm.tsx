// ゲームに参加するフォーム。名前とゲームIDを入れて参加する

import { useState, type SubmitEvent } from 'react';

import { api } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { TextField } from '../../components/TextField.tsx';
import type { Session } from '../../session.ts';

interface Props {
  name: string;
  /** 最初に入れておくゲームID（参加用のリンクから開いたとき） */
  initialGameId: string;
  onNameChange: (name: string) => void;
  onEnter: (session: Session) => void;
}

export function JoinGameForm({ name, initialGameId, onNameChange, onEnter }: Props) {
  const [gameId, setGameId] = useState(initialGameId);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  async function joinGame(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (joining) return;
    setJoining(true);
    setError(null);
    try {
      await enterGame(gameId.trim(), name.trim());
    } finally {
      setJoining(false);
    }
  }

  async function enterGame(gameId: string, playerName: string) {
    const res = await api.games[':gameId'].players.$post({ param: { gameId }, json: { name: playerName } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter(await res.json());
  }

  return (
    <form className="form" onSubmit={joinGame}>
      {/* リンクから開いたときはゲームIDが入っているので、名前から打てるようにする */}
      <TextField label="名前" value={name} onChange={onNameChange} autoComplete="nickname" autoFocus={initialGameId !== ''} required />
      {/* ゲームIDは大文字だけなので、小文字で打っても大文字にする */}
      <TextField
        label="ゲームID"
        value={gameId}
        onChange={(value) => setGameId(value.toUpperCase())}
        autoCapitalize="characters"
        autoComplete="off"
        required
      />
      <button type="submit" className="button-primary" disabled={joining || name.trim() === '' || gameId.trim() === ''}>
        参加する
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}
