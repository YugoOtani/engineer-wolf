// 準備完了にする質問と、取り消すボタン（§9 Phase 6）。押したら onChanged を呼び、状態を取り直してもらう

import { useState } from 'react';

import { api, authHeaders, type SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { OptionList } from '../../components/OptionList.tsx';
import type { Session } from '../../session.ts';
import { PendingPlayers } from '../game/PendingPlayers.tsx';

interface Props {
  session: Session;
  /** 自分が準備完了にしているか */
  ready: boolean;
  players: SharedView['players'];
  onChanged: () => void;
}

export function ReadyForm({ session, ready, players, onChanged }: Props) {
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

  if (ready) {
    return (
      <Dock label="準備完了" done>
        <h2 className="dock-title">
          <span className="dock-check">✔</span> 準備完了
        </h2>
        <PendingPlayers players={players} isDone={(p) => p.ready} />
        <button type="button" className="button-quiet" onClick={changeReady}>
          まだ話す
        </button>
        <ErrorMessage message={error} />
      </Dock>
    );
  }
  return (
    <Dock label="準備完了にする">
      <OptionList options={[{ key: 'ready', label: '準備完了' }]} onSelect={changeReady} />
      <ErrorMessage message={error} />
    </Dock>
  );
}
