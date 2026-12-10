// ゲームから抜けるボタン（開始前だけ）。目立たないよう、左上の出口のアイコンにする。
// 抜けると参加者から外れるので、最初の画面の「戻る」ボタンも出さない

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
    <div className="lobby-icon">
      <button type="button" className="icon-button" aria-label="ゲームから抜ける" title="ゲームから抜ける" onClick={leaveGame}>
        <ExitIcon />
      </button>
      <ErrorMessage message={error} />
    </div>
  );
}

function ExitIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l-4 4 4 4M11 12h9" />
    </svg>
  );
}
