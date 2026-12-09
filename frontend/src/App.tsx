import { useState, type FormEvent } from 'react';

import { api } from './api.ts';

interface Credentials {
  gameId: string;
  playerId: string;
  token: string;
}

export function App() {
  const [name, setName] = useState('');
  // token は段階2（参加・開始）で使う。画面には出さない
  const [me, setMe] = useState<Credentials | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function createGame(e: FormEvent) {
    e.preventDefault();
    const res = await api.games.$post({ json: { name } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    setMe(await res.json());
  }

  if (me) {
    return (
      <>
        <p>ゲームID: {me.gameId}</p>
        <p>あなたのID: {me.playerId}</p>
      </>
    );
  }

  return (
    <form onSubmit={createGame}>
      <label>
        名前
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="submit">ゲームを作る</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
