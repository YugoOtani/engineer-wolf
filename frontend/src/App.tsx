import { useState } from 'react';

import { api } from './api.ts';

export function App() {
  const [gameId, setGameId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function createGame() {
    const res = await api.games.$post({ json: { name: 'host' } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    setGameId((await res.json()).gameId);
  }

  return (
    <>
      <button type="button" onClick={createGame}>
        ゲームを作る
      </button>
      {gameId && <p>ゲームID: {gameId}</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
