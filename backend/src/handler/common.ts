// リソースをまたいで共通に使うもの（認証ヘッダーの検証、エラー応答）。
// 本文の検証はルートごとの仕様なので、各リソースのファイル（games.ts など）に書く。
// 実行環境（Node.js、Bun、Workers など）に依存するものは置かないこと。

import type { Context } from 'hono';

import type { ErrorResponse } from '../../../shared/api.ts';
import type { ServiceError } from '../service/game-service.ts';

/** 本人だと名乗るためのヘッダー。GET でも送れるように、本文ではなくヘッダーに入れる */
export const PLAYER_ID_HEADER = 'x-player-id';
export const TOKEN_HEADER = 'x-player-token';

// ヘッダーがそろっているかだけを見る。プレイヤーとの照合は GameService で行う
export function validateAuthHeaders(value: Record<string, string>, c: Context) {
  const playerId = value[PLAYER_ID_HEADER];
  const token = value[TOKEN_HEADER];
  if (!playerId || !token) {
    return c.json({ error: 'プレイヤーを確かめられませんでした。参加し直してください' } satisfies ErrorResponse, 401);
  }
  return { [PLAYER_ID_HEADER]: playerId, [TOKEN_HEADER]: token };
}

// 失敗の種類ごとのステータスコード
const ERROR_STATUS = {
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  REJECTED: 400,
  UNAVAILABLE: 500,
} as const satisfies Record<ServiceError['kind'], number>;

/** service の失敗を ErrorResponse にして返す */
export function errorResponse(c: Context, error: ServiceError) {
  return c.json({ error: error.message } satisfies ErrorResponse, ERROR_STATUS[error.kind]);
}
