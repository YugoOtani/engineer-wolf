import type { Result } from '../../../../backend/src/types/result.ts';
import { api, authHeaders } from '../../api.ts';
import type { Session } from '../../session.ts';
import { readEvents } from '../../sse.ts';

const RETRY_MIN_MS = 1_000;
const RETRY_MAX_MS = 30_000;
const POLL_MS = 1_500;
// 同じオリジンの全タブで1本に抑え、HTTP/1.1 でも投票や状態取得の接続枠を空ける。
const CONNECTION_LOCK = 'engineer-wolf:events';

export async function watchGameChanges(
  session: Session,
  reload: (poll: boolean) => Promise<void>,
  onError: (message: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const locks = import.meta.env.VITE_LIVE_UPDATES === 'poll' ? undefined : navigator.locks;
  while (!signal.aborted) {
    const watched = await locks?.request(CONNECTION_LOCK, { ifAvailable: true }, async (lock) => {
      if (!lock || signal.aborted) return false;
      await watchSse(session, () => void reload(false), onError, signal);
      return true;
    }).catch(() => false);
    if (watched || signal.aborted) return;

    // 他のタブが SSE を使っているか、Web Locks が使えない環境では短いリクエストに切り替える。
    await reload(true);
    await sleep(POLL_MS, signal);
  }
}

/**
 * signal で中断されるまで、変化の通知を受け取り続ける。通知のたびに onChange を呼ぶ。
 * 切れたら、待つ時間を延ばしながらつなぎ直す。つなぎ直しても直らないエラー（4xx）ならやめる。
 */
async function watchSse(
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
  if (signal.aborted) return Promise.resolve();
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
