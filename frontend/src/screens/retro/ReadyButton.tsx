// 準備完了にするボタンと、取り消すボタン（§9 Phase 6）。押したら onChanged を呼び、状態を取り直してもらう

import { useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';

interface Props {
  session: Session;
  /** 自分が準備完了にしているか */
  ready: boolean;
  /** 最終スプリントなら、全員がそろうとリリース判定に進む */
  isLastSprint: boolean;
  onChanged: () => void;
}

export function ReadyButton({ session, ready, isLastSprint, onChanged }: Props) {
  const [error, setError] = useState<string | null>(null);

  async function changeReady() {
    const args = { param: { gameId: session.gameId }, header: authHeaders(session) };
    const res = ready ? await api.games[':gameId'].ready.$delete(args) : await api.games[':gameId'].ready.$post(args);
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    onChanged();
  }

  return (
    <>
      {ready && <p>ほかの人を待っています</p>}
      <button type="button" onClick={changeReady}>
        {ready ? 'まだ話す' : isLastSprint ? '準備完了（リリース判定へ）' : '準備完了（次のスプリントへ）'}
      </button>
      <ErrorMessage message={error} />
    </>
  );
}
