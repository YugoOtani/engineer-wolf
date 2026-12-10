// 参加中のゲームを共有データと個人データに分けて取得する。
// SSE の通知または定期取得のどちらでも、データは本人の認証で取り直す。
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Result } from '../../../../backend/src/types/result.ts';
import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { watchGameChanges } from './watchGameChanges.ts';

export interface GameState {
  shared: SharedView;
  private: PrivateView;
}

export function useGameState(session: Session) {
  const [state, setState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const { gameId, playerId, token } = session;
  const reload = useCallback(async (poll = false) => {
    const request = ++latest.current;
    const result = await fetchGameState({ gameId, playerId, token }, poll);
    if (request !== latest.current) return;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setState(result.value);
    setError(null);
  }, [gameId, playerId, token]);

  useEffect(() => {
    void reload();
    const controller = new AbortController();
    void watchGameChanges({ gameId, playerId, token }, reload, setError, controller.signal);
    return () => {
      controller.abort();
      latest.current += 1;
    };
  }, [gameId, playerId, token, reload]);

  return { state, error, reload };
}

// 同じ更新番号の共有データと個人データがそろってから画面に反映する。
async function fetchGameState(session: Session, poll: boolean): Promise<Result<GameState>> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const result = await fetchViews(session, poll);
    if (!result.ok || result.value.shared.revision === result.value.private.revision) return result;
  }
  return { ok: false, error: '状態が更新されています。次の通知で取り直します' };
}

async function fetchViews(session: Session, poll: boolean): Promise<Result<GameState>> {
  const args = { param: { gameId: session.gameId }, header: authHeaders(session) };
  const [sharedRes, privateRes] = await Promise.all([
    api.games[':gameId'].shared.$get({ ...args, query: poll ? { poll: '1' } : {} }),
    api.games[':gameId'].private.$get(args),
  ]);
  if (!sharedRes.ok) return { ok: false, error: (await sharedRes.json()).error };
  if (!privateRes.ok) return { ok: false, error: (await privateRes.json()).error };
  return { ok: true, value: { shared: await sharedRes.json(), private: await privateRes.json() } };
}
