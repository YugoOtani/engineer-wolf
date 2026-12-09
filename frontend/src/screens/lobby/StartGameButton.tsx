// ゲームを始めるボタン（ホストだけに出す）。始めたらボタンの代わりにそのことを出す

import { useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';

export function StartGameButton({ session }: { session: Session }) {
  const [started, setStarted] = useState(false);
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
    setStarted(true);
  }

  // 開始したことや自分の役職は、段階3の GET /shared と GET /private で全員に表示する
  if (started) return <p>ゲームを始めました</p>;
  return (
    <>
      <button type="button" onClick={startGame}>
        ゲームを始める
      </button>
      <ErrorMessage message={error} />
    </>
  );
}
