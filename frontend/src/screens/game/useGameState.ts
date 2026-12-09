// 参加中のゲームの状態（共有データと個人データ）を、サーバーから取って持っておくフック。
//
// なぜあるか
// - ゲームの状態を取る処理を1か所にまとめる。InGame は、ここから受け取った状態を画面に並べるだけにする
// - 状態を変える操作（ゲームを始めるなど）の応答には、変わったあとの状態を載せない。
//   変えたあとは、必ずここで GET /shared と GET /private を取り直す（AGENTS.md「情報の公開範囲」）
// - 画面を開いたら、SSE を待たずにすぐ reload する。SSE がつながるのが遅れても、読み込み中のまま待たせないため
// - サーバーから SSE（GET /events）で「変わった」という通知を受けたら reload する。通知には中身がないので、必ず GET で取り直す。
//   つないだ直後にもサーバーから1回届くので、つなぎ直したとき（切れていたあいだの変化）もそれで取る。
//   自分で状態を変えたあとも、通知を待たずに onChanged から reload する（通知より先に画面を変えるため）
//
// 決めていること
// - 共有データと個人データは2つそろってから state に入れる。片方だけ新しい状態を画面に出さないため
// - 取れなかったときは error に文言を入れ、state は前の値のままにする。画面が消えずに残り、reload し直せば直る。
//   通信できなかったときも api.ts がエラーの応答にして返すので、ここで例外を受け止めなくてよい
// - SSE が切れたら、少し待ってつなぎ直す。待つ時間は失敗が続くほど延ばす（サーバーが止まっているときに送り続けないため）。
//   ただし 4xx（本人を確かめられない、ゲームがない）は、つなぎ直しても直らないのでやめ、エラーを出したままにする
// - reload が続けて呼ばれたら、最後に送った要求の結果だけを使う。先に送った要求の応答があとから届くと、
//   新しい状態を古い状態で上書きしてしまうため（SSE の通知が続けて来たときに起きやすい）

import { useCallback, useEffect, useRef, useState } from 'react';

import type { Result } from '../../../../backend/src/types/result.ts';
import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { readEvents } from '../../sse.ts';

/** つなぎ直すまでに待つ時間。失敗が続くたびに倍にし、最大でも RETRY_MAX_MS */
const RETRY_MIN_MS = 1_000;
const RETRY_MAX_MS = 30_000;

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
    const result = await fetchGameState({ gameId, playerId, token });
    if (request !== latest.current) return;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setState(result.value);
    setError(null);
  }, [gameId, playerId, token]);

  // 画面を開いたらすぐに取り、そのあとは変化の通知を受け取る（別のゲームに入り直したら、取り直してつなぎ直す）
  useEffect(() => {
    void reload();
    const controller = new AbortController();
    void watchChanges({ gameId, playerId, token }, () => void reload(), setError, controller.signal);
    return () => controller.abort();
  }, [gameId, playerId, token, reload]);

  return { state, error, reload };
}

/** 共有データと個人データを取る。2つそろったときだけ成功にする */
async function fetchGameState(session: Session): Promise<Result<GameState>> {
  const args = { param: { gameId: session.gameId }, header: authHeaders(session) };
  const [sharedRes, privateRes] = await Promise.all([
    api.games[':gameId'].shared.$get(args),
    api.games[':gameId'].private.$get(args),
  ]);
  if (!sharedRes.ok) return { ok: false, error: (await sharedRes.json()).error };
  if (!privateRes.ok) return { ok: false, error: (await privateRes.json()).error };
  return { ok: true, value: { shared: await sharedRes.json(), private: await privateRes.json() } };
}

/**
 * signal で中断されるまで、変化の通知を受け取り続ける。通知のたびに onChange を呼ぶ。
 * 切れたら、待つ時間を延ばしながらつなぎ直す。つなぎ直しても直らないエラー（4xx）ならやめる。
 */
async function watchChanges(
  session: Session,
  onChange: () => void,
  onError: (message: string) => void,
  signal: AbortSignal,
): Promise<void> {
  let wait = RETRY_MIN_MS;
  while (!signal.aborted) {
    const result = await listen(session, onChange, signal);
    if (signal.aborted) return;
    if (result.ok) {
      // いったんはつながったので、待つ時間を最初に戻す
      wait = RETRY_MIN_MS;
      onError('サーバーとの接続が切れました。つなぎ直しています');
    } else {
      onError(result.error.message);
      if (!result.error.retry) return;
    }
    await sleep(wait, signal);
    wait = Math.min(wait * 2, RETRY_MAX_MS);
  }
}

/**
 * GET /events に1回つなぎ、切れるまで通知のたびに onChange を呼ぶ。
 * 切れたら成功を返す。つながらなかったら、文言と、つなぎ直せば直る見込みがあるか（retry）を返す。
 */
async function listen(
  session: Session,
  onChange: () => void,
  signal: AbortSignal,
): Promise<Result<void, { message: string; retry: boolean }>> {
  const res = await api.games[':gameId'].events.$get(
    { param: { gameId: session.gameId }, header: authHeaders(session) },
    { init: { signal } },
  );
  if (!res.ok) {
    const retry = !(res.status >= 400 && res.status < 500);
    return { ok: false, error: { message: (await res.json()).error, retry } };
  }
  if (res.body !== null) await readEvents(res.body, onChange);
  return { ok: true, value: undefined };
}

/** ms だけ待つ。signal で中断されたら、すぐに返る */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done, { once: true });
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    }
  });
}
