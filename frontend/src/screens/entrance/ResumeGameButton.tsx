// 最後に入ったゲームに戻るボタン。タブを閉じたり、間違えて抜けたりしたときに使う。
// 戻る前に、まだそのゲームに入れるかを確かめる。入れなければ（ゲームがない、本人を確かめられない）忘れて、ボタンを消す

import { useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { forgetLastSession, type Session } from '../../session.ts';

interface Props {
  session: Session;
  onEnter: (session: Session) => void;
}

export function ResumeGameButton({ session, onEnter }: Props) {
  const [error, setError] = useState<string | null>(null);
  /** もう戻れないと分かったら true。ボタンを消し、エラーだけを残す */
  const [gone, setGone] = useState(false);

  async function resume() {
    const res = await api.games[':gameId'].shared.$get({
      query: {},
      param: { gameId: session.gameId },
      header: authHeaders(session),
    });
    if (res.ok) {
      onEnter(session);
      return;
    }
    setError((await res.json()).error);
    if (cannotResume(res.status)) {
      forgetLastSession(session);
      setGone(true);
    }
  }

  return (
    <div className="screen-bottom">
      {!gone && (
        <button type="button" className="button-secondary" onClick={resume}>
          ゲーム {session.gameId} に戻る
        </button>
      )}
      <ErrorMessage message={error} />
    </div>
  );
}

/** やり直しても戻れない失敗か（4xx: ゲームがない、本人を確かめられない）。通信できないだけ（5xx）なら、やり直せる */
function cannotResume(status: number): boolean {
  return status >= 400 && status < 500;
}
