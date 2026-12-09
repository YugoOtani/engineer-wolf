// 状態が変わったことを SSE で知らせる応答を作る。
// 何を購読するかは呼ぶ側（各リソースのハンドラ）が subscribe で渡す。ここはゲームのことを知らない。
// 実行環境（Node.js、Bun、Workers など）に依存するものは置かないこと（hono/streaming はどこでも動く）。

import type { Context, TypedResponse } from 'hono';
import { streamSSE, type SSEStreamingApi } from 'hono/streaming';

import type { ServiceResult } from '../service/game-service.ts';
import type { Unsubscribe } from '../util/pubsub.ts';
import { errorResponse } from './common.ts';

/**
 * SSE で送るイベント。中身は載せない（AGENTS.md「情報の公開範囲」）。受け取った側は GET /shared と /private で取り直す
 * - changed: ゲームの状態が変わった。つないだ直後にも1回送る（切れていたあいだの変化を取り直してもらうため）
 */
const CHANGED = { event: 'changed', data: '' };

/** 何も起きなくても、この間隔でコメントを送る。しばらく何も流れない接続を、途中の中継が切ってしまうのを防ぐため */
const KEEP_ALIVE_MS = 25_000;

/**
 * subscribe で購読し、変わるたびに changed を SSE で送る。購読できなければ JSON のエラーで返す。
 * 戻り値の型は書かない（errorResponse と 200 の text の型を、そのまま hc に届けるため）
 */
export function streamChanges(c: Context, subscribe: (onChange: () => void) => ServiceResult<Unsubscribe>) {
  let notify = () => {};
  // 本人を確かめられなかったときに JSON のエラーで返せるよう、ストリームを始める前に購読する。
  // 書き込み先のストリームはまだないので、つなぐまでに届いた通知は捨てる（つないだ直後に changed を送るので取りこぼさない）
  const result = subscribe(() => notify());
  // 購読できなければ普通の JSON のエラーで返し、できたときだけストリームを開く
  if (!result.ok) return errorResponse(c, result.error);
  const unsubscribe = result.value;

  // streamSSE の応答は、hc の型ではステータスが決まらず、フロントで res.ok を見てもエラーの応答と絞り込めない。
  // そのため、200 の text だと型を書いておく
  return streamSSE(c, async (stream) => {
    // 切断（ブラウザを閉じた、通信が切れた）を、何かを待つより先に受け取れるようにしておく
    const closed = waitForClose(stream);
    // notifyに値がセットされたので変化が通知されるようになる
    notify = () => void stream.writeSSE(CHANGED);
    const stopKeepAlive = startKeepAlive(stream);
    try {
      await stream.writeSSE(CHANGED);
      await closed;
    } finally {
      stopKeepAlive();
      unsubscribe();
    }
  }) as Response & TypedResponse<string, 200, 'text'>;
}

/** 切断されたら呼ばれる Promise */
function waitForClose(stream: SSEStreamingApi): Promise<void> {
  return new Promise((resolve) => stream.onAbort(resolve));
}

/** KEEP_ALIVE_MS ごとにコメントを送り始める。停止するための関数を返す */
function startKeepAlive(stream: SSEStreamingApi): () => void {
  const timer = setInterval(() => void stream.write(': keep-alive\n\n'), KEEP_ALIVE_MS);
  return () => clearInterval(timer);
}
