// ゲームを始めるボタン（ホストだけに出す）。始めたら onStarted を呼び、状態を取り直してもらう

import { useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';

export function StartGameButton({ session, onStarted }: { session: Session; onStarted: () => void }) {
  const [error, setError] = useState<string | null>(null);

  async function startGame() {
    const res = await api.games[':gameId'].start.$post({
      param: { gameId: session.gameId },
      header: authHeaders(session),
    });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    onStarted();
  }

  return (
    <>
      <button type="button" className="button-primary" onClick={startGame}>
        ゲームを始める
      </button>
      <ErrorMessage message={error} />
    </>
  );
}
