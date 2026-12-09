// ゲームから抜けるボタン（開始前だけ）。抜けると参加者から外れるので、最初の画面の「戻る」ボタンも出さない

import { useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { forgetLastSession, type Session } from '../../session.ts';

export function LeaveGameButton({ session, onLeave }: { session: Session; onLeave: () => void }) {
  const [error, setError] = useState<string | null>(null);

  async function leaveGame() {
    const res = await api.games[':gameId'].players.me.$delete({
      param: { gameId: session.gameId },
      header: authHeaders(session),
    });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    forgetLastSession(session);
    onLeave();
  }

  return (
    <>
      <button type="button" className="button-quiet" onClick={leaveGame}>
        ゲームから抜ける
      </button>
      <ErrorMessage message={error} />
    </>
  );
}
