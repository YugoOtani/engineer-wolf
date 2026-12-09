// サーバーの API を呼ぶためのクライアント。型は backend/src/handler/main.ts の AppType から決まる。
// 例: await api.games.$post({ json: { name } })

import { hc, type InferResponseType } from 'hono/client';

import type { AppType } from '../../backend/src/handler/main.ts';

export const api = hc<AppType>('/').api;

/** 本人だと名乗るための情報（gameId、playerId、token）。ゲームを作ったときの応答の型から決める */
export type Credentials = InferResponseType<typeof api.games.$post, 200>;

/**
 * 本人の確認が要る API に付けるヘッダー。
 * ヘッダー名を間違えると hc の型でエラーになるので、backend と定数を共有しなくてよい。
 */
export function authHeaders(me: Pick<Credentials, 'playerId' | 'token'>) {
  return { 'x-player-id': me.playerId, 'x-player-token': me.token };
}
