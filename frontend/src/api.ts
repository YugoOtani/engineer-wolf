// サーバーの API を呼ぶためのクラス。型は backend/src/handler/main.ts の AppType から決まる。
// 例: await api.games.$post({ json: { name } })
//
// 通信できなかったときも、サーバーが JSON でないエラーを返したときも、ErrorResponse の形のエラー応答にして返す。
// 呼ぶ側は例外を気にせず、どの API も `if (!res.ok) setError((await res.json()).error)` の形でエラーを出せる。

import { hc, type InferResponseType } from 'hono/client';

import type { AppType } from '../../backend/src/handler/main.ts';
import type { ErrorResponse } from '../../shared/api.ts';

/**
 * hc が使う fetch。失敗を例外ではなく ErrorResponse の応答にする。
 * ブラウザのキャッシュは使わない（cache: 'no-store'）。ブラウザは、同じ URL への GET が通信中だと、
 * キャッシュに使えるかを見るために次の GET を待たせることがある。SSE（GET /events）は応答が終わらないので、
 * 同じゲームの2人目以降の接続が止まってしまう（サーバーも Cache-Control: no-store を返す）
 * - 通信できない（オフライン、サーバーが止まっている）と fetch は例外を投げる → 503 にする
 * - サーバーより手前（開発時の Vite の中継、本番の中継など）が HTML などのエラーを返すと、本文を JSON として読めない
 *   → ステータスはそのままで、本文だけを ErrorResponse にする
 */
const fetchWithoutThrowing: typeof fetch = async (input, init) => {
  let res: Response;
  try {
    res = await fetch(input, { ...init, cache: 'no-store' });
  } catch {
    return errorResponse('サーバーにつながりませんでした。通信できる状態か確かめて、やり直してください', 503);
  }
  if (!res.ok && !res.headers.get('Content-Type')?.includes('application/json')) {
    return errorResponse('サーバーでエラーが起きました。しばらくしてからやり直してください', res.status);
  }
  return res;
};

function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message } satisfies ErrorResponse, { status });
}

export const api = hc<AppType>('/', { fetch: fetchWithoutThrowing }).api;

/** 本人だと名乗るための情報（gameId、playerId、token）。ゲームを作ったときの応答の型から決める */
export type Credentials = InferResponseType<typeof api.games.$post, 200>;

/** 全員に同じ内容の状態（GET /shared） */
export type SharedView = InferResponseType<(typeof api.games)[':gameId']['shared']['$get'], 200>;

/** 本人だけに見せる状態（GET /private） */
export type PrivateView = InferResponseType<(typeof api.games)[':gameId']['private']['$get'], 200>;

export type GameCommand = NonNullable<import('hono/client').InferRequestType<
  (typeof api.games)[':gameId']['commands']['$post']
>['json']>['command'];

/**
 * 本人の確認が要る API に付けるヘッダー。
 * ヘッダー名を間違えると hc の型でエラーになるので、backend と定数を共有しなくてよい。
 */
export function authHeaders(me: Pick<Credentials, 'playerId' | 'token'>) {
  return { 'x-player-id': me.playerId, 'x-player-token': me.token };
}
