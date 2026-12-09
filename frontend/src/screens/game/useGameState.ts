// 参加中のゲームの状態（共有データと個人データ）を、サーバーから取って持っておくフック。
//
// なぜあるか
// - ゲームの状態を取る処理を1か所にまとめる。InGame は、ここから受け取った状態を画面に並べるだけにする
// - 状態を変える操作（ゲームを始めるなど）の応答には、変わったあとの状態を載せない。
//   変えたあとは、必ずここで GET /shared と GET /private を取り直す（AGENTS.md「情報の公開範囲」）
// - 段階4で SSE の「変わった」という通知を受けたら reload を呼ぶようにする。そのときも、足すのはこのフックの中だけで済む。
//   それまでは画面のボタン（ReloadButton）と、状態を変えたあとの onChanged から呼ぶ
//
// 決めていること
// - 共有データと個人データは2つそろってから state に入れる。片方だけ新しい状態を画面に出さないため
// - 取れなかったときは error に文言を入れ、state は前の値のままにする。画面が消えずに残り、reload し直せば直る。
//   通信できなかったときも api.ts がエラーの応答にして返すので、ここで例外を受け止めなくてよい
// - reload が続けて呼ばれたら、最後に送った要求の結果だけを使う。先に送った要求の応答があとから届くと、
//   新しい状態を古い状態で上書きしてしまうため（SSE の通知が続けて来たときに起きやすい）

import { useCallback, useEffect, useRef, useState } from 'react';

import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';

export interface GameState {
  shared: SharedView;
  private: PrivateView;
}

export function useGameState(session: Session) {
  /** 取れるまでは null */
  const [state, setState] = useState<GameState | null>(null);
  /** 最後の取得が失敗したときの文言。成功したら null に戻す */
  const [error, setError] = useState<string | null>(null);
  /** 最後に送った要求の番号。これと違う番号の応答は古いので捨てる */
  const latest = useRef(0);

  const { gameId, playerId, token } = session;
  const reload = useCallback(async () => {
    const request = ++latest.current;
    const args = { param: { gameId }, header: authHeaders({ playerId, token }) };
    const [sharedRes, privateRes] = await Promise.all([
      api.games[':gameId'].shared.$get(args),
      api.games[':gameId'].private.$get(args),
    ]);
    if (request !== latest.current) return;

    if (!sharedRes.ok) {
      setError((await sharedRes.json()).error);
      return;
    }
    if (!privateRes.ok) {
      setError((await privateRes.json()).error);
      return;
    }
    const next = { shared: await sharedRes.json(), private: await privateRes.json() };
    // 本文を読んでいるあいだに、新しい要求が送られているかもしれないので、もう一度確かめる
    if (request !== latest.current) return;
    setState(next);
    setError(null);
  }, [gameId, playerId, token]);

  // 画面を開いたとき（と、別のゲームに入り直したとき）に取る
  useEffect(() => {
    void reload();
  }, [reload]);

  return { state, error, reload };
}
